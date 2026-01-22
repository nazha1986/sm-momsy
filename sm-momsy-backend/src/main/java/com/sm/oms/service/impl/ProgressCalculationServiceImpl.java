// ProgressCalculationServiceImpl.java - FIXED VERSION
package com.sm.oms.service.impl;

import com.sm.oms.domain.entity.Port;
import com.sm.oms.domain.entity.TrackingContainer;
import com.sm.oms.domain.entity.TrackingEvent;
import com.sm.oms.domain.entity.enums.LifecycleState;
import com.sm.oms.domain.repository.TrackingContainerRepository;
import com.sm.oms.dto.mapper.GeoLocationMapper;
import com.sm.oms.dto.mapper.PortMapper;
import com.sm.oms.dto.response.TrackingProgressResponse;
import com.sm.oms.service.PortDistanceCalculator;
import com.sm.oms.service.ProgressCalculationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.apache.commons.lang3.SerializationUtils;
import org.hibernate.Hibernate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class ProgressCalculationServiceImpl implements ProgressCalculationService {

    private final PortDistanceCalculator portDistanceCalculator;
    private final PortMapper portMapper;
    private final GeoLocationMapper geoLocationMapper;
    private final TrackingContainerRepository trackingRepository;

    @Value("${progress.calculation.weights.milestone:0}")
    private double milestoneWeight;

    @Value("${progress.calculation.weights.geographic:1}")
    private double geographicWeight;

    @Value("${progress.calculation.weights.time:0}")
    private double timeWeight;

    private static final Map<LifecycleState, Integer> MILESTONE_ORDER = new LinkedHashMap<>();
    static {
        MILESTONE_ORDER.put(LifecycleState.CREATED, 0);
        MILESTONE_ORDER.put(LifecycleState.PENDING_DATA, 0);
        MILESTONE_ORDER.put(LifecycleState.CARRIER_UNAVAILABLE, 0);
        MILESTONE_ORDER.put(LifecycleState.BOOKING_CONFIRMED, 1);
        MILESTONE_ORDER.put(LifecycleState.LOADED, 2);
        MILESTONE_ORDER.put(LifecycleState.DEPARTED, 3);
        MILESTONE_ORDER.put(LifecycleState.IN_TRANSIT, 4);
        MILESTONE_ORDER.put(LifecycleState.ARRIVED_AT_PORT, 5);
        MILESTONE_ORDER.put(LifecycleState.CUSTOMS_CLEARANCE, 6);
        MILESTONE_ORDER.put(LifecycleState.OUT_FOR_DELIVERY, 7);
        MILESTONE_ORDER.put(LifecycleState.DELIVERED, 8);
        MILESTONE_ORDER.put(LifecycleState.CANCELLED, 8);
        MILESTONE_ORDER.put(LifecycleState.LOST, 8);
    }

    private static final int TOTAL_MILESTONES = 8;

    // ✅ FIX: Cambiato da readOnly = true a readOnly = false
    @Override
    @Transactional(readOnly = false)  // ✅ CRITICAL FIX
    public Optional<TrackingProgressResponse> calculateProgress(
        TrackingContainer tracking,
        List<TrackingEvent> events
    ) {
        try {
            // ✅ Inizializza entità lazy WITHIN transaction
            initializeEntities(tracking);

            // ✅ FIX: Calcola SEMPRE il geographic progress se disponibile
            Double geographicProgress = 0.0;
            
            if (tracking.getCurrentLocationEntity() != null && 
                tracking.getCurrentLocationEntity().getLatitude() != null &&
                tracking.getOriginPortEntity() != null &&
                tracking.getDestinationPortEntity() != null) {
                
                Double calculatedProgress = calculateGeographicProgress(tracking);
                
                if (calculatedProgress != null) {
                    geographicProgress = calculatedProgress;
                    
                    // ✅ FIX: Aggiorna progressPercentage SOLO se maggiore
                    int currentPercentage = tracking.getProgressPercentage() != null ? 
                        tracking.getProgressPercentage() : 0;
                    
                    if (calculatedProgress.intValue() > currentPercentage) {
                        tracking.setProgressPercentage(calculatedProgress.intValue());
                        // ✅ ORA il save funziona perché la transazione NON è read-only!
                        trackingRepository.save(tracking);
                        log.info("✅ Updated progressPercentage to {}% for {}", 
                            calculatedProgress.intValue(), 
                            tracking.getTrackingNumber());
                    }
                }
            } else {
                log.debug("⚠️ Cannot calculate geographic progress - missing data for {}", 
                    tracking.getTrackingNumber());
                // ✅ Usa il valore corrente se disponibile
                geographicProgress = tracking.getProgressPercentage() != null ? 
                    Double.valueOf(tracking.getProgressPercentage()) : 0.0;
            }

            // ✅ Calcola overall progress
            double overall = 0.0;
            double totalWeight = 0.0;

            if (geographicProgress != null && geographicWeight > 0) {
                overall += geographicProgress * geographicWeight;
                totalWeight += geographicWeight;
            }

            if (totalWeight > 0) {
                overall = overall / totalWeight * (milestoneWeight + geographicWeight + timeWeight);
            }

            // ✅ Build response
            TrackingProgressResponse response = TrackingProgressResponse.builder()
                .overallProgress(Math.round(overall * 10.0) / 10.0)
                .breakdown(TrackingProgressResponse.ProgressBreakdown.builder()
                    .geographicProgress(geographicProgress)
                    .milestoneWeight(milestoneWeight)
                    .geographicWeight(geographicWeight)
                    .timeWeight(timeWeight)
                    .build())
                .currentMilestone(getMilestoneName(tracking.getLifecycleState()))
                .nextMilestone(getNextMilestone(tracking.getLifecycleState()))
                .milestonesCompleted(getMilestoneIndex(tracking.getLifecycleState()))
                .totalMilestones(TOTAL_MILESTONES)
                .containerLoadDatetime(tracking.getContainerLoadDatetime())
                .estimatedArrival(tracking.getCurrentEta())
                .daysElapsed(calculateDaysElapsed(tracking))
                .daysRemaining(calculateDaysRemaining(tracking))
                .onSchedule(tracking.getDelayDays() == null || tracking.getDelayDays() <= 0)
                .build();

            // ✅ Enrich with geographic data
            enrichWithGeographicData(response, tracking);

            log.info("✅ Calculated progress for {}: {}%", 
                tracking.getTrackingNumber(), 
                response.getOverallProgress());

            return Optional.of(response);

        } catch (Exception e) {
            log.error("❌ Error calculating progress for {}: {}", 
                tracking.getTrackingNumber(), 
                e.getMessage(), e);
            return Optional.empty();
        }
    }

    // ✅ Initialize all lazy-loaded entities WITHIN transaction
    private void initializeEntities(TrackingContainer tracking) {
        if (tracking.getOriginPortEntity() != null) {
            Hibernate.initialize(tracking.getOriginPortEntity());
        }
        if (tracking.getDestinationPortEntity() != null) {
            Hibernate.initialize(tracking.getDestinationPortEntity());
        }
        if (tracking.getCurrentLocationEntity() != null) {
            Hibernate.initialize(tracking.getCurrentLocationEntity());
        }
    }

    @Override
    public Double calculateMilestoneProgress(TrackingContainer tracking) {
        LifecycleState state = tracking.getLifecycleState();
        if (state == null) {
            return 0.0;
        }

        Integer currentMilestone = MILESTONE_ORDER.get(state);
        if (currentMilestone == null) {
            log.warn("Unknown lifecycle state for milestone calculation: {}", state);
            return 0.0;
        }

        double progress = ((double) currentMilestone / TOTAL_MILESTONES) * 100.0;
        return Math.min(100.0, Math.max(0.0, progress));
    }

    @Override
    public Double calculateGeographicProgress(TrackingContainer tracking) {
        // ✅ Entities should already be initialized by caller
        if (tracking.getOriginPortEntity() == null || 
            tracking.getDestinationPortEntity() == null) {
            log.debug("Missing port data for geographic progress calculation");
            return null;
        }

        Port origin = tracking.getOriginPortEntity();
        Port destination = tracking.getDestinationPortEntity();

        // ✅ FIX: Determine current position correctly
        Port current;
        
        if (tracking.getCurrentLocationEntity() != null && 
            tracking.getCurrentLocationEntity().getLatitude() != null) {
            
            // ✅ Clone DESTINATION port and override with current coordinates
            // This ensures we calculate: origin → current → destination
            current = (Port) SerializationUtils.clone((Port) Hibernate.unproxy(destination));
            current.setLatitude(tracking.getCurrentLocationEntity().getLatitude());
            current.setLongitude(tracking.getCurrentLocationEntity().getLongitude());
            current.setPortName(tracking.getCurrentLocationEntity().getLocationName());
            current.setCountryCode(tracking.getCurrentLocationEntity().getCountryCode());
            current.setCountryName(tracking.getCurrentLocationEntity().getCountryName());
            current.setRegionName(tracking.getCurrentLocationEntity().getRegionName());
            
            log.debug("📍 Using current location: {} (lat={}, lon={})", 
                current.getPortName(),
                current.getLatitude(),
                current.getLongitude()
            );
        } else {
            // ✅ No current location - assume still at origin (0% progress)
            log.debug("📍 No current location available - assuming at origin");
            current = origin;
        }

        // ✅ Calculate distances: origin → current → destination
        PortDistanceCalculator.DistanceResult distances = 
            portDistanceCalculator.calculateJourneyDistances(origin, current, destination);

        if (distances.getTotalDistance().compareTo(BigDecimal.ZERO) <= 0) {
            log.warn("⚠️ Total distance is zero or negative - cannot calculate progress");
            return 0.0;
        }

        // ✅ Calculate progress: distanceTraveled / totalDistance * 100
        double progress = distances.getDistanceTraveled()
            .divide(distances.getTotalDistance(), 4, java.math.RoundingMode.HALF_UP)
            .multiply(new BigDecimal("100"))
            .doubleValue();

        log.debug("📊 Geographic progress: {}% (traveled: {} nm, total: {} nm, remaining: {} nm)", 
            Math.round(progress * 10.0) / 10.0,
            distances.getDistanceTraveled(),
            distances.getTotalDistance(),
            distances.getRemainingDistance()
        );

        // ✅ Ensure progress is between 0-100
        return Math.min(100.0, Math.max(0.0, progress));
    }

    @Override
    public Double calculateTimeProgress(TrackingContainer tracking) {
        LocalDateTime loadDate = tracking.getContainerLoadDatetime();
        LocalDateTime eta = tracking.getCurrentEta();

        if (loadDate == null || eta == null) {
            return null;
        }

        LocalDateTime now = LocalDateTime.now();

        if (now.isBefore(loadDate)) {
            return 0.0;
        }

        if (now.isAfter(eta)) {
            return 100.0;
        }

        long totalDuration = ChronoUnit.HOURS.between(loadDate, eta);
        long elapsed = ChronoUnit.HOURS.between(loadDate, now);

        if (totalDuration <= 0) {
            return 100.0;
        }

        double progress = ((double) elapsed / totalDuration) * 100.0;
        return Math.min(100.0, Math.max(0.0, progress));
    }

    // ✅ Entities are already initialized
    private void enrichWithGeographicData(
        TrackingProgressResponse response,
        TrackingContainer tracking
    ) {
        if (tracking.getOriginPortEntity() != null) {
            response.setOriginPort(portMapper.toResponse(tracking.getOriginPortEntity()));
        }

        if (tracking.getDestinationPortEntity() != null) {
            response.setDestinationPort(portMapper.toResponse(tracking.getDestinationPortEntity()));
        }

        if (tracking.getCurrentLocationEntity() != null) {
            response.setCurrentLocation(geoLocationMapper.toResponse(tracking.getCurrentLocationEntity()));
        }

        if (tracking.getOriginPortEntity() != null && 
            tracking.getDestinationPortEntity() != null) {
            
            Port origin = tracking.getOriginPortEntity();
            Port destination = tracking.getDestinationPortEntity();
            Port currentForDistance = origin;

            PortDistanceCalculator.DistanceResult distances = 
                portDistanceCalculator.calculateJourneyDistances(origin, currentForDistance, destination);

            response.setTotalDistance(distances.getTotalDistance());
            response.setDistanceTraveled(distances.getDistanceTraveled());
            response.setRemainingDistance(distances.getRemainingDistance());
        }
    }

    private Integer calculateDaysElapsed(TrackingContainer tracking) {
        if (tracking.getContainerLoadDatetime() == null) {
            return null;
        }

        LocalDateTime loadDate = tracking.getContainerLoadDatetime();
        LocalDateTime now = LocalDateTime.now();

        if (now.isBefore(loadDate)) {
            return 0;
        }

        return (int) ChronoUnit.DAYS.between(loadDate, now);
    }

    private Integer calculateDaysRemaining(TrackingContainer tracking) {
        if (tracking.getCurrentEta() == null) {
            return null;
        }

        LocalDateTime eta = tracking.getCurrentEta();
        LocalDateTime now = LocalDateTime.now();

        long remaining = ChronoUnit.DAYS.between(now, eta);
        return (int) Math.max(0, remaining);
    }

    private String getMilestoneName(LifecycleState state) {
        if (state == null) {
            return "Unknown";
        }

        switch (state) {
            case CREATED:
            case PENDING_DATA:
            case CARRIER_UNAVAILABLE:
                return "Booking Created";
            case BOOKING_CONFIRMED:
                return "Booking Confirmed";
            case LOADED:
                return "Container Loaded";
            case DEPARTED:
                return "Departed Origin";
            case IN_TRANSIT:
                return "In Transit";
            case ARRIVED_AT_PORT:
                return "Arrived at Port";
            case CUSTOMS_CLEARANCE:
                return "Customs Clearance";
            case OUT_FOR_DELIVERY:
                return "Out for Delivery";
            case DELIVERED:
                return "Delivered";
            case CANCELLED:
                return "Cancelled";
            case LOST:
                return "Lost";
            default:
                return state.name();
        }
    }

    private String getNextMilestone(LifecycleState current) {
        if (current == null) {
            return "Booking Confirmed";
        }

        Integer currentIndex = MILESTONE_ORDER.get(current);
        if (currentIndex == null || currentIndex >= TOTAL_MILESTONES) {
            return "Completed";
        }

        for (Map.Entry<LifecycleState, Integer> entry : MILESTONE_ORDER.entrySet()) {
            if (entry.getValue() == currentIndex + 1) {
                return getMilestoneName(entry.getKey());
            }
        }

        return "Completed";
    }

    private Integer getMilestoneIndex(LifecycleState state) {
        if (state == null) {
            return 0;
        }
        return MILESTONE_ORDER.getOrDefault(state, 0);
    }
}
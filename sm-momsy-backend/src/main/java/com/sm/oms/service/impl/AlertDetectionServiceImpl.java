// src/main/java/com/sm/oms/service/impl/AlertDetectionServiceImpl.java
package com.sm.oms.service.impl;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;

import org.springframework.stereotype.Service;

import com.sm.oms.domain.entity.TrackingContainer;
import com.sm.oms.domain.entity.TrackingEvent;
import com.sm.oms.domain.entity.enums.AlertSeverity;
import com.sm.oms.domain.entity.enums.AlertType;
import com.sm.oms.domain.entity.enums.EventType;
import com.sm.oms.domain.entity.enums.LifecycleState;
import com.sm.oms.domain.repository.TrackingEventRepository;
import com.sm.oms.integration.model.StandardizedTrackingData;
import com.sm.oms.service.AlertDetectionService;
import com.sm.oms.service.model.DetectedAlert;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class AlertDetectionServiceImpl implements AlertDetectionService {

    private final TrackingEventRepository eventRepository;

    // Thresholds (could be moved to application.yml)
    private static final int DELAY_THRESHOLD_DAYS = 2;
    private static final int SEVERE_DELAY_THRESHOLD_DAYS = 5;
    private static final int CRITICAL_DELAY_THRESHOLD_DAYS = 7;
    private static final int NO_UPDATE_THRESHOLD_DAYS = 7;
    private static final int EXPIRING_SOON_THRESHOLD_DAYS = 5;
    private static final int ETA_CHANGE_THRESHOLD_HOURS = 48;
    private static final int CUSTOMS_CLEARANCE_THRESHOLD_DAYS = 3;
    private static final int PORT_CONGESTION_THRESHOLD_DAYS = 5;

    @Override
    public List<DetectedAlert> detectAlerts(
        TrackingContainer tracking,
        StandardizedTrackingData newData
    ) {
        List<DetectedAlert> alerts = new ArrayList<>();
        
        log.debug("Detecting alerts for tracking: {}", tracking.getTrackingNumber());

        // 1. Check for delays
        if (hasSignificantDelay(tracking, newData)) {
            alerts.add(createDelayAlert(tracking, newData));
        }

        // 2. Check for ETA changes
        if (hasEtaChanged(tracking, newData)) {
            alerts.add(createEtaChangeAlert(tracking, newData));
        }

        // 3. Check for no recent updates
        if (hasNoRecentUpdates(tracking)) {
            alerts.add(createNoUpdateAlert(tracking));
        }

        // 4. Check if expiring soon
        if (isExpiringSoon(tracking)) {
            alerts.add(createExpiringSoonAlert(tracking));
        }

        // 5. Check if carrier data unavailable
        if (!newData.getDataAvailable()) {
            alerts.add(createCarrierErrorAlert(tracking, newData));
        }

        // 6. Check if arrival imminent
        if (isArrivalImminent(tracking, newData)) {
            alerts.add(createArrivalImminentAlert(tracking, newData));
        }

        // ✅ 7. Check for customs issues
        if (hasCustomsIssue(tracking, newData)) {
            alerts.add(createCustomsIssueAlert(tracking));
        }

        // ✅ 8. Check for port congestion
        if (hasPortCongestion(tracking)) {
            alerts.add(createPortCongestionAlert(tracking));
        }

        // ✅ 9. Check for rollover
        if (hasRollover(tracking, newData)) {
            alerts.add(createRolloverAlert(tracking, newData));
        }

        // ✅ 10. Check for weather delay
        if (hasWeatherDelay(newData)) {
            alerts.add(createWeatherDelayAlert(tracking, newData));
        }

        log.info("Detected {} alerts for tracking: {}", 
            alerts.size(), tracking.getTrackingNumber());
        
        return alerts;
    }

    @Override
    public boolean isExpiringSoon(TrackingContainer tracking) {
        if (tracking.getExpiresAt() == null) {
            return false;
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime expiresAt = tracking.getExpiresAt();
        long daysUntilExpiration = ChronoUnit.DAYS.between(now, expiresAt);

        return daysUntilExpiration <= EXPIRING_SOON_THRESHOLD_DAYS && 
               daysUntilExpiration > 0;
    }

    @Override
    public boolean hasSignificantDelay(
        TrackingContainer tracking,
        StandardizedTrackingData newData
    ) {
        // Scenario 1: Current ETA vs Original ETA
        if (tracking.getOriginalEta() != null && newData.getEstimatedArrival() != null) {
            LocalDateTime originalEta = tracking.getOriginalEta();
            LocalDateTime newEta = newData.getEstimatedArrival();
            long daysDifference = ChronoUnit.DAYS.between(originalEta, newEta);
            return daysDifference >= DELAY_THRESHOLD_DAYS;
        }

        // Scenario 2: Check delay_days field
        if (tracking.getDelayDays() != null && 
            tracking.getDelayDays() >= DELAY_THRESHOLD_DAYS) {
            return true;
        }

        return false;
    }

    @Override
    public boolean hasEtaChanged(
        TrackingContainer tracking,
        StandardizedTrackingData newData
    ) {
        if (tracking.getCurrentEta() == null || newData.getEstimatedArrival() == null) {
            return false;
        }

        LocalDateTime currentEta = tracking.getCurrentEta();
        LocalDateTime newEta = newData.getEstimatedArrival();
        long hoursDifference = Math.abs(ChronoUnit.HOURS.between(currentEta, newEta));

        return hoursDifference >= ETA_CHANGE_THRESHOLD_HOURS;
    }

    @Override
    public boolean hasNoRecentUpdates(TrackingContainer tracking) {
        if (tracking.getLastPollAt() == null) {
            return false;
        }

        LocalDateTime lastPoll = tracking.getLastPollAt();
        LocalDateTime now = LocalDateTime.now();
        long daysSinceLastUpdate = ChronoUnit.DAYS.between(lastPoll, now);

        return daysSinceLastUpdate >= NO_UPDATE_THRESHOLD_DAYS;
    }

    // ✅ NEW: Check for customs issues
    private boolean hasCustomsIssue(
        TrackingContainer tracking,
        StandardizedTrackingData newData
    ) {
        // Check if stuck in customs for too long
        if (tracking.getLifecycleState() == LifecycleState.CUSTOMS_CLEARANCE) {
            LocalDateTime lastEventTime = getLastEventTime(tracking);
            if (lastEventTime != null) {
                long daysInCustoms = ChronoUnit.DAYS.between(lastEventTime, LocalDateTime.now());
                if (daysInCustoms >= CUSTOMS_CLEARANCE_THRESHOLD_DAYS) {
                    return true;
                }
            }
        }

        // Check for customs-related hold events in carrier data
        if (newData.getEvents() != null) {
            boolean hasCustomsHold = newData.getEvents().stream()
                .anyMatch(e -> e.getEventType() == EventType.ON_HOLD &&
                              e.getDescription() != null &&
                              e.getDescription().toLowerCase().contains("customs"));
            if (hasCustomsHold) {
                return true;
            }
        }

        return false;
    }

    // ✅ NEW: Check for port congestion
    private boolean hasPortCongestion(TrackingContainer tracking) {
        if (tracking.getLifecycleState() == LifecycleState.ARRIVED_AT_PORT) {
            LocalDateTime arrivalTime = getLastEventTime(tracking);
            if (arrivalTime != null) {
                long daysAtPort = ChronoUnit.DAYS.between(arrivalTime, LocalDateTime.now());
                if (daysAtPort >= PORT_CONGESTION_THRESHOLD_DAYS) {
                    return true;
                }
            }
        }
        return false;
    }

    // ✅ NEW: Check for vessel rollover
    private boolean hasRollover(
        TrackingContainer tracking,
        StandardizedTrackingData newData
    ) {
        // Check if vessel name changed unexpectedly
        String currentVessel = (String) tracking.getConfig().get("vesselName");
        String newVessel = newData.getVesselName();

        if (currentVessel != null && newVessel != null && 
            !currentVessel.equals(newVessel) &&
            tracking.getLifecycleState().ordinal() < LifecycleState.DEPARTED.ordinal()) {
            return true;
        }

        return false;
    }

    // ✅ NEW: Check for weather delay
    private boolean hasWeatherDelay(StandardizedTrackingData newData) {
        if (newData.getEvents() != null) {
            return newData.getEvents().stream()
                .anyMatch(e -> {
                    String desc = e.getDescription();
                    return desc != null && (
                        desc.toLowerCase().contains("weather") ||
                        desc.toLowerCase().contains("storm") ||
                        desc.toLowerCase().contains("typhoon") ||
                        desc.toLowerCase().contains("hurricane") ||
                        desc.toLowerCase().contains("adverse weather")
                    );
                });
        }
        return false;
    }

    private boolean isArrivalImminent(
        TrackingContainer tracking,
        StandardizedTrackingData newData
    ) {
        LocalDateTime eta = newData.getEstimatedArrival() != null 
            ? newData.getEstimatedArrival() 
            : tracking.getCurrentEta();

        if (eta == null) {
            return false;
        }

        LocalDateTime now = LocalDateTime.now();
        long hoursUntilArrival = ChronoUnit.HOURS.between(now, eta);

        return hoursUntilArrival <= 48 && hoursUntilArrival > 0;
    }

    // ✅ NEW: Get last event timestamp for tracking
    private LocalDateTime getLastEventTime(TrackingContainer tracking) {
        List<TrackingEvent> events = eventRepository
            .findByTrackingIdOrderByTimestampDesc(tracking.getId());

        if (events.isEmpty()) {
            return null;
        }

        return events.get(0).getEventTimestamp();
    }

    // ==================== ALERT CREATION METHODS ====================

    private DetectedAlert createDelayAlert(
        TrackingContainer tracking,
        StandardizedTrackingData newData
    ) {
        LocalDateTime originalEta = tracking.getOriginalEta();
        LocalDateTime newEta = newData.getEstimatedArrival();
        long daysDifference = ChronoUnit.DAYS.between(originalEta, newEta);

        AlertSeverity severity;
        if (daysDifference >= CRITICAL_DELAY_THRESHOLD_DAYS) {
            severity = AlertSeverity.CRITICAL;
        } else if (daysDifference >= SEVERE_DELAY_THRESHOLD_DAYS) {
            severity = AlertSeverity.ERROR;
        } else {
            severity = AlertSeverity.WARNING;
        }

        return DetectedAlert.builder()
            .alertType(AlertType.DELAY)
            .severity(severity)
            .title("Shipment Delayed")
            .message(String.format("ETA postponed by %d days. New ETA: %s", 
                daysDifference, newEta))
            .impact("Arrival delayed. Please inform customer.")
            .daysUntilArrival(calculateDaysUntilArrival(newEta))
            .build();
    }

    private DetectedAlert createEtaChangeAlert(
        TrackingContainer tracking,
        StandardizedTrackingData newData
    ) {
        LocalDateTime currentEta = tracking.getCurrentEta();
        LocalDateTime newEta = newData.getEstimatedArrival();
        long hoursDifference = ChronoUnit.HOURS.between(currentEta, newEta);
        String direction = hoursDifference > 0 ? "later" : "earlier";

        return DetectedAlert.builder()
            .alertType(AlertType.ETA_CHANGE)
            .severity(AlertSeverity.INFO)
            .title("ETA Changed")
            .message(String.format(
                "Estimated arrival time changed by %d hours (%s). New ETA: %s",
                Math.abs(hoursDifference), direction, newEta))
            .impact("Revised arrival time")
            .daysUntilArrival(calculateDaysUntilArrival(newEta))
            .build();
    }

    private DetectedAlert createNoUpdateAlert(TrackingContainer tracking) {
        LocalDateTime lastPoll = tracking.getLastPollAt();
        long daysSinceUpdate = ChronoUnit.DAYS.between(lastPoll, LocalDateTime.now());

        return DetectedAlert.builder()
            .alertType(AlertType.NO_UPDATE)
            .severity(AlertSeverity.WARNING)
            .title("No Recent Updates")
            .message(String.format("No tracking updates received for %d days", daysSinceUpdate))
            .impact("Container status unknown. Carrier may have issues.")
            .build();
    }

    private DetectedAlert createExpiringSoonAlert(TrackingContainer tracking) {
        LocalDateTime expiresAt = tracking.getExpiresAt();
        long daysUntilExpiration = ChronoUnit.DAYS.between(LocalDateTime.now(), expiresAt);

        return DetectedAlert.builder()
            .alertType(AlertType.EXPIRING_SOON)
            .severity(AlertSeverity.WARNING)
            .title("Tracking Expiring Soon")
            .message(String.format("This tracking will expire in %d days", daysUntilExpiration))
            .impact("Tracking will be automatically disabled")
            .build();
    }

    private DetectedAlert createCarrierErrorAlert(
        TrackingContainer tracking,
        StandardizedTrackingData newData
    ) {
        return DetectedAlert.builder()
            .alertType(AlertType.CARRIER_ERROR)
            .severity(AlertSeverity.ERROR)
            .title("Carrier API Error")
            .message("Failed to retrieve tracking data from carrier: " + 
                (newData.getErrorMessage() != null ? newData.getErrorMessage() : "Unknown error"))
            .impact("Unable to update tracking information")
            .build();
    }

    private DetectedAlert createArrivalImminentAlert(
        TrackingContainer tracking,
        StandardizedTrackingData newData
    ) {
        LocalDateTime eta = newData.getEstimatedArrival() != null 
            ? newData.getEstimatedArrival() 
            : tracking.getCurrentEta();
        long hoursUntilArrival = ChronoUnit.HOURS.between(LocalDateTime.now(), eta);

        return DetectedAlert.builder()
            .alertType(AlertType.ARRIVAL_IMMINENT)
            .severity(AlertSeverity.INFO)
            .title("Arrival Imminent")
            .message(String.format("Container arriving in approximately %d hours", hoursUntilArrival))
            .impact("Prepare for customs and delivery")
            .daysUntilArrival(0)
            .build();
    }

    // ✅ NEW: Create customs issue alert
    private DetectedAlert createCustomsIssueAlert(TrackingContainer tracking) {
        LocalDateTime lastEventTime = getLastEventTime(tracking);
        long daysInCustoms = lastEventTime != null 
            ? ChronoUnit.DAYS.between(lastEventTime, LocalDateTime.now())
            : 0;

        return DetectedAlert.builder()
            .alertType(AlertType.CUSTOMS_ISSUE)
            .severity(AlertSeverity.WARNING)
            .title("Customs Clearance Delay")
            .message(String.format(
                "Container has been in customs clearance for %d days", daysInCustoms))
            .impact("May cause delivery delays. Contact customs broker.")
            .build();
    }

    // ✅ NEW: Create port congestion alert
    private DetectedAlert createPortCongestionAlert(TrackingContainer tracking) {
        LocalDateTime arrivalTime = getLastEventTime(tracking);
        long daysAtPort = arrivalTime != null 
            ? ChronoUnit.DAYS.between(arrivalTime, LocalDateTime.now())
            : 0;

        return DetectedAlert.builder()
            .alertType(AlertType.PORT_CONGESTION)
            .severity(AlertSeverity.WARNING)
            .title("Port Congestion")
            .message(String.format(
                "Container has been at port for %d days without unloading", daysAtPort))
            .impact("Potential demurrage charges and delivery delays")
            .build();
    }

    // ✅ NEW: Create rollover alert
    private DetectedAlert createRolloverAlert(
        TrackingContainer tracking,
        StandardizedTrackingData newData
    ) {
        String oldVessel = (String) tracking.getConfig().get("vesselName");
        String newVessel = newData.getVesselName();

        return DetectedAlert.builder()
            .alertType(AlertType.ROLLOVER)
            .severity(AlertSeverity.WARNING)
            .title("Container Rolled Over")
            .message(String.format("Container moved from vessel %s to %s", oldVessel, newVessel))
            .impact("Departure date and ETA may change")
            .build();
    }

    // ✅ NEW: Create weather delay alert
    private DetectedAlert createWeatherDelayAlert(
        TrackingContainer tracking,
        StandardizedTrackingData newData
    ) {
        // Extract weather info from events
        String weatherInfo = newData.getEvents().stream()
            .filter(e -> {
                String desc = e.getDescription();
                return desc != null && (
                    desc.toLowerCase().contains("weather") ||
                    desc.toLowerCase().contains("storm") ||
                    desc.toLowerCase().contains("typhoon") ||
                    desc.toLowerCase().contains("hurricane")
                );
            })
            .map(StandardizedTrackingData.StandardizedEvent::getDescription)
            .findFirst()
            .orElse("Adverse weather conditions detected");

        return DetectedAlert.builder()
            .alertType(AlertType.WEATHER_DELAY)
            .severity(AlertSeverity.INFO)
            .title("Weather Delay")
            .message(weatherInfo)
            .impact("Vessel may experience delays due to weather conditions")
            .build();
    }

    private Integer calculateDaysUntilArrival(LocalDateTime eta) {
        if (eta == null) {
            return null;
        }

        LocalDateTime now = LocalDateTime.now();
        long days = ChronoUnit.DAYS.between(now, eta);
        return (int) Math.max(0, days);
    }
}
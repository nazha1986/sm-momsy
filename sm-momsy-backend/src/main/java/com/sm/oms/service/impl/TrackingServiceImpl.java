// TrackingServiceImpl.java - VERSIONE REFACTORED CON HELPERS
package com.sm.oms.service.impl;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.*;
import java.util.stream.Collectors;

import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.CollectionUtils;

import com.sm.oms.config.CarrierIntegrationProperties;
import com.sm.oms.domain.entity.Carrier;
import com.sm.oms.domain.entity.GeoLocation;
import com.sm.oms.domain.entity.Location;
import com.sm.oms.domain.entity.Port;
import com.sm.oms.domain.entity.TrackingAlert;
import com.sm.oms.domain.entity.TrackingContainer;
import com.sm.oms.domain.entity.TrackingEvent;
import com.sm.oms.domain.entity.TrackingLocation;
import com.sm.oms.domain.entity.User;
import com.sm.oms.domain.entity.UserAlertRead;
import com.sm.oms.domain.entity.enums.AlertSeverity;
import com.sm.oms.domain.entity.enums.ArrivalUrgency;
import com.sm.oms.domain.entity.enums.EventType;
import com.sm.oms.domain.entity.enums.LifecycleState;
import com.sm.oms.domain.entity.enums.SystemState;
import com.sm.oms.domain.entity.enums.TrackingNumberType;
import com.sm.oms.domain.repository.CarrierRepository;
import com.sm.oms.domain.repository.LocationRepository;
import com.sm.oms.domain.repository.TrackingAlertRepository;
import com.sm.oms.domain.repository.TrackingContainerRepository;
import com.sm.oms.domain.repository.TrackingEventRepository;
import com.sm.oms.domain.repository.UserAlertReadRepository;
import com.sm.oms.domain.repository.UserRepository;
import com.sm.oms.dto.mapper.TrackingAlertMapper;
import com.sm.oms.dto.mapper.TrackingEventMapper;
import com.sm.oms.dto.mapper.TrackingMapper;
import com.sm.oms.dto.request.CreateTrackingRequest;
import com.sm.oms.dto.request.UpdateTrackingRequest;
import com.sm.oms.dto.response.PageResponse;
import com.sm.oms.dto.response.TrackingAlertResponse;
import com.sm.oms.dto.response.TrackingDetailResponse;
import com.sm.oms.dto.response.TrackingEventResponse;
import com.sm.oms.dto.response.TrackingResponse;
import com.sm.oms.dto.response.TrackingStatsResponse;
import com.sm.oms.exception.ErrorCode;
import com.sm.oms.exception.custom.DuplicateResourceException;
import com.sm.oms.exception.custom.ResourceNotFoundException;
import com.sm.oms.exception.custom.ValidationException;
import com.sm.oms.integration.carrier.CarrierAdapter;
import com.sm.oms.integration.carrier.CarrierAdapterFactory;
import com.sm.oms.integration.model.StandardizedTrackingData;
import com.sm.oms.security.SecurityUtils;
import com.sm.oms.service.CarrierIntegrationService;
import com.sm.oms.service.ProgressUpdateService;
import com.sm.oms.service.TrackingService;
import com.sm.oms.service.helper.TrackingEventProcessor;
import com.sm.oms.service.helper.TrackingLocationHelper;
import com.sm.oms.service.helper.TrackingStateTransitionHelper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class TrackingServiceImpl implements TrackingService {

    private final TrackingContainerRepository trackingRepository;
    private final CarrierRepository carrierRepository;
    private final LocationRepository locationRepository;
    private final TrackingAlertRepository alertRepository;
    private final TrackingEventRepository eventRepository;
    private final UserAlertReadRepository userAlertReadRepository;
    private final UserRepository userRepository;
    private final TrackingMapper trackingMapper;
    private final TrackingEventMapper eventMapper;
    private final TrackingAlertMapper alertMapper;
    private final CarrierIntegrationProperties carrierProperties;
    private final CarrierIntegrationService carrierIntegrationService;
    private final ProgressUpdateService progressUpdateService;

    // ✅ HELPERS
    private final TrackingLocationHelper locationHelper;
    private final TrackingStateTransitionHelper stateTransitionHelper;
    private final TrackingEventProcessor eventProcessor;
    private final CarrierAdapterFactory adapterFactory;

    // ============================================
    // READ OPERATIONS
    // ============================================

    @Override
    @Transactional(readOnly = true)
    public TrackingResponse getTrackingById(UUID id) {
        TrackingContainer tracking = trackingRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException(
                ErrorCode.TRACKING_NOT_FOUND,
                "Tracking not found"
            ));

        checkUserHasAccessToTracking(tracking);

        TrackingResponse response = trackingMapper.toResponse(tracking);
        response.setUnresolvedAlertsCount(alertRepository.countUnresolvedByTrackingId(id));

        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<TrackingResponse> getAllTrackings(
        String search,
        UUID carrierId,
        SystemState systemState,
        LifecycleState lifecycleState,
        List<UUID> locationIds,
        LocalDateTime createdFrom,
        LocalDateTime createdTo,
        Boolean hasAlerts,
        Integer etaDays,
        Pageable pageable
    ) {
        List<UUID> effectiveLocationIds = getEffectiveLocationIds(locationIds);

        Page<TrackingContainer> trackingPage = trackingRepository.findByFilters(
            search,
            carrierId,
            systemState,
            lifecycleState,
            effectiveLocationIds,
            createdFrom,
            createdTo,
            hasAlerts,
            etaDays,
            pageable
        );

        PageResponse<TrackingResponse> response = trackingMapper.toPageResponse(trackingPage);
        enrichWithAlertsCount(response.getContent());

        return response;
    }

    @Override
    @Transactional(readOnly = true)
    public TrackingDetailResponse getTrackingDetail(UUID id) {
        log.debug("Fetching tracking detail for id: {}", id);

        TrackingContainer tracking = trackingRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException(
                ErrorCode.TRACKING_NOT_FOUND,
                "Tracking not found with id: " + id
            ));

        checkUserHasAccessToTracking(tracking);

        TrackingResponse trackingResponse = trackingMapper.toResponse(tracking);
        trackingResponse.setUnresolvedAlertsCount(
            alertRepository.countUnresolvedByTrackingId(id)
        );

        // Get events
        List<TrackingEvent> events = eventRepository
            .findByTrackingIdOrderByTimestampDesc(id);
        List<TrackingEventResponse> eventResponses = eventMapper.toResponseList(events);

        // Get alerts
        List<TrackingAlert> alerts = alertRepository
            .findByTrackingIdOrderByCreatedAtDesc(id);
        List<TrackingAlertResponse> alertResponses = alertMapper.toResponseList(alerts);
        enrichAlertsWithReadStatus(alertResponses);

        // Generate intelligent summary
        TrackingDetailResponse.TrackingSummary summary = generateTrackingSummary(
            tracking,
            events,
            alerts
        );

        return TrackingDetailResponse.builder()
            .tracking(trackingResponse)
            .events(eventResponses)
            .alerts(alertResponses)
            .summary(summary)
            .build();
    }

    @Override
    @Transactional(readOnly = true)
    @Cacheable(value = "tracking_stats")
    public TrackingStatsResponse getTrackingStats() {
        log.debug("📊 Fetching tracking statistics");

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime sevenDaysLater = now.plusDays(7);

        long totalActive = trackingRepository.countActiveTrackings();
        long arrivingSoon = trackingRepository.countArrivingSoon(now, sevenDaysLater);
        long totalAlerts = alertRepository.countUnresolved();

        // Stats by carrier
        Map<String, Long> byCarrier = new HashMap<>();
        List<Object[]> carrierStats = trackingRepository.countByCarrier();
        for (Object[] row : carrierStats) {
            String carrierCode = (String) row[0];
            Long count = (Long) row[1];
            byCarrier.put(carrierCode, count);
        }

        // Stats by status
        Map<String, Long> byStatus = new HashMap<>();
        List<Object[]> statusStats = trackingRepository.countBySystemState();
        for (Object[] row : statusStats) {
            SystemState state = (SystemState) row[0];
            Long count = (Long) row[1];

            switch (state) {
                case TRACKING_ACTIVE:
                    byStatus.put("active", count);
                    break;
                case TRACKING_PAUSED:
                    byStatus.put("paused", count);
                    break;
                case NO_DATA_AVAILABLE:
                    byStatus.put("no_data", count);
                    break;
                case MANUAL_UPDATE:
                    byStatus.put("manual", count);
                    break;
            }
        }

        long completed = trackingRepository.count() - totalActive -
            byStatus.getOrDefault("paused", 0L) -
            byStatus.getOrDefault("no_data", 0L) -
            byStatus.getOrDefault("manual", 0L);

        byStatus.put("completed", Math.max(0, completed));

        return TrackingStatsResponse.builder()
            .totalActive(totalActive)
            .arrivingSoon(arrivingSoon)
            .totalAlerts(totalAlerts)
            .byCarrier(byCarrier)
            .byStatus(byStatus)
            .build();
    }

    @Override
    @Transactional(readOnly = true)
    public List<TrackingResponse> getArrivingSoon(Integer daysThreshold, Integer limit) {
        log.debug("📦 Fetching trackings arriving soon (within {} days)", daysThreshold);

        if (daysThreshold == null) {
            daysThreshold = 30;
        }
        if (limit == null) {
            limit = 50;
        }

        LocalDateTime now = LocalDateTime.now();
        LocalDateTime threshold = now.plusDays(daysThreshold);

        List<UUID> locationIds = getEffectiveLocationIds(null);

        List<TrackingContainer> trackings = trackingRepository.findArrivingSoon(
            now,
            threshold,
            locationIds,
            PageRequest.of(0, limit, Sort.by(Sort.Direction.ASC, "currentEta"))
        );

        List<TrackingResponse> responses = trackingMapper.toResponseList(trackings);
        enrichWithAlertsCount(responses);

        log.debug("Found {} trackings arriving within {} days",
            responses.size(), daysThreshold);

        return responses;
    }

    // ============================================
    // CREATE OPERATIONS - USING HELPERS
    // ============================================

    @Override
    @Transactional
    @CacheEvict(value = "trackings", allEntries = true)
    public TrackingResponse createTracking(CreateTrackingRequest request) {
        log.info("Creating new tracking: {}", request.getTrackingNumber());

        // Validation
        if (trackingRepository.existsByTrackingNumberAndNotDeleted(
            request.getTrackingNumber())) {
            throw new DuplicateResourceException(
                ErrorCode.TRACKING_ALREADY_IN_USE,
                "Active tracking with number " + request.getTrackingNumber() +
                    " already exists"
            );
        }

        Carrier carrier = carrierRepository.findById(request.getCarrierId())
            .orElseThrow(() -> new ResourceNotFoundException(
                ErrorCode.CARRIER_NOT_FOUND,
                "Carrier not found with id: " + request.getCarrierId()
            ));

        locationRepository.findById(request.getPrimaryLocationId())
            .orElseThrow(() -> new ResourceNotFoundException(
                ErrorCode.LOCATION_NOT_FOUND,
                "Primary location not found with id: " + request.getPrimaryLocationId()
            ));

        User currentUser = getCurrentUser();

        // Create tracking
        TrackingContainer tracking = trackingMapper.toEntity(request);
        // ✅ AUTO-DETECT tracking number type
        CarrierAdapter adapter = adapterFactory.getAdapter(carrier.getCode());
        TrackingNumberType detectedType = adapter.detectTrackingNumberType(
            request.getTrackingNumber()
        );
        tracking.setTrackingNumberType(detectedType);
        tracking.setCarrier(carrier);
        tracking.setCreatedBy(currentUser);

        // Set initial states
        tracking.setLifecycleState(LifecycleState.CREATED);
        tracking.setSystemState(SystemState.TRACKING_ACTIVE);
        tracking.setCarrierIntegrationPending(true);
        tracking.setFailedPollAttempts(0);
        tracking.setDelayDays(0);

        // DO NOT set default ETA - wait for carrier data
        tracking.setCurrentEta(null);
        tracking.setOriginalEta(null);

        // ✅ USE HELPER - Resolve ports
        Port originPort = locationHelper.resolvePort(request.getOriginPort(), "origin");
        Port destinationPort = locationHelper.resolvePort(
            request.getDestinationPort(),
            "destination"
        );

        tracking.setOriginPortEntity(originPort);
        tracking.setDestinationPortEntity(destinationPort);

        // Set container load datetime
        if (tracking.getContainerLoadDatetime() == null) {
            tracking.setContainerLoadDatetime(LocalDateTime.now());
        }

        // Set expiration
        Integer maxDurationDays = (Integer) request.getConfig().get("maxDurationDays");
        if (maxDurationDays == null) {
            maxDurationDays = 60;
        }
        tracking.setExpiresAt(LocalDateTime.now().plusDays(maxDurationDays));

        // Set next poll time - immediate first poll
        tracking.setNextPollAt(LocalDateTime.now());

        // Save tracking
        TrackingContainer savedTracking = trackingRepository.save(tracking);

        // Create initial event
        createInitialTrackingEvent(savedTracking);

        // Handle locations
        handleTrackingLocations(
            savedTracking,
            request.getPrimaryLocationId(),
            request.getLocationIds()
        );

        // Reload to get locations
        savedTracking = trackingRepository.findById(savedTracking.getId()).orElseThrow();

        // ✅ Fetch and process initial carrier data
        if (carrier.getApiEnabled()) {
            try {
                log.info("🔄 Triggering initial carrier data fetch for: {}",
                    savedTracking.getTrackingNumber());

                StandardizedTrackingData initialData = carrierIntegrationService
                    .fetchTrackingData(
                        savedTracking.getTrackingNumber(),
                        carrier.getId()
                    );

                if (initialData.getDataAvailable()) {
                    // ✅ Process FULL tracking data including events
                    processTrackingDataOnCreation(savedTracking, initialData);

                    savedTracking.setCarrierIntegrationPending(false);
                    savedTracking.setLastPollAt(LocalDateTime.now());

                    // Calculate progress after initial data
                    progressUpdateService.calculateAndPersistProgress(savedTracking);

                    trackingRepository.save(savedTracking);

                    log.info("✅ Initial carrier data processed successfully with {} events",
                        initialData.getEvents() != null ?
                            initialData.getEvents().size() : 0);
                } else {
                    log.warn("⚠️ No initial data available from carrier");
                }
            } catch (Exception ex) {
                log.error("❌ Failed to fetch initial carrier data", ex);
                savedTracking.setLastPollError(ex.getMessage());
                savedTracking.setFailedPollAttempts(1);
                trackingRepository.save(savedTracking);
            }
        }

        log.info("✅ Tracking created: {}", savedTracking.getId());

        TrackingResponse response = trackingMapper.toResponse(savedTracking);
        response.setUnresolvedAlertsCount(0L);

        return response;
    }

    /**
     * ✅ Process complete tracking data on creation - USING HELPERS
     */
    private void processTrackingDataOnCreation(
        TrackingContainer tracking,
        StandardizedTrackingData data
    ) {
        // 1. Update location string
        if (data.getCurrentLocation() != null) {
            tracking.setCurrentLocation(data.getCurrentLocation());
        }

        // 2. ✅ USE HELPER - Update current location entity
        if (data.getCurrentLocationCode() != null || data.getCurrentLocation() != null) {
            try {
                locationHelper.updateCurrentLocation(
                    tracking,
                    data.getCurrentLocationCode(),
                    data.getCurrentLocation()
                );
            } catch (Exception e) {
                log.error("❌ Failed to update current location", e);
            }
        }

        // 3. Update ETA
        if (data.getEstimatedArrival() != null) {
            tracking.setCurrentEta(data.getEstimatedArrival());
            tracking.setOriginalEta(data.getEstimatedArrival());
            log.info("📅 Set ETA from carrier: {}", data.getEstimatedArrival());
        }

        // 4. ✅ USE HELPERS - Process lifecycle state with ORIGIN/DESTINATION logic
        if (data.getSuggestedLifecycleState() != null) {
            GeoLocation currentLocationEntity = tracking.getCurrentLocationEntity();

            boolean atOrigin = locationHelper.isAtPortByCoordinates(
                currentLocationEntity,
                tracking.getOriginPortEntity()
            );

            boolean atDestination = locationHelper.isAtPortByCoordinates(
                currentLocationEntity,
                tracking.getDestinationPortEntity()
            );

            log.debug("🗺️ Location check for {}: atOrigin={}, atDestination={}, suggested={}",
                tracking.getTrackingNumber(),
                atOrigin,
                atDestination,
                data.getSuggestedLifecycleState());

            LifecycleState finalState = stateTransitionHelper.determineLifecycleStateByLocation(
                data.getSuggestedLifecycleState(),
                atOrigin,
                atDestination,
                tracking.getLifecycleState()
            );

            if (finalState != tracking.getLifecycleState()) {
                log.info("🔄 Initial lifecycle state for {}: {} -> {}",
                    tracking.getTrackingNumber(),
                    tracking.getLifecycleState(),
                    finalState);

                tracking.setLifecycleState(finalState);
            }
        }

        // 5. ✅ USE HELPER - Process events
        if (data.getEvents() != null && !data.getEvents().isEmpty()) {
            int newEventsCount = eventProcessor.processEventsOnCreation(
                tracking,
                data.getEvents()
            );

            log.info("✅ Added {} events on creation for tracking: {}",
                newEventsCount, tracking.getTrackingNumber());
        }

        // 6. Update vessel info
        if (data.getVesselName() != null) {
            Map<String, Object> config = new HashMap<>(tracking.getConfig());
            config.put("vesselName", data.getVesselName());
            if (data.getVoyageNumber() != null) {
                config.put("voyageNumber", data.getVoyageNumber());
            }
            tracking.setConfig(config);
        }

        // 7. Store raw response
        if (data.getRawData() != null) {
            tracking.setLastRawResponse(data.getRawData());
        }
    }

    private void createInitialTrackingEvent(TrackingContainer tracking) {
        TrackingEvent creationEvent = new TrackingEvent();
        creationEvent.setTracking(tracking);
        creationEvent.setEventType(EventType.UNKNOWN);
        creationEvent.setEventTimestamp(LocalDateTime.now());
        creationEvent.setDescription("Tracking created in system");
        creationEvent.setLocationName(
            tracking.getOriginPortEntity() != null ?
                tracking.getOriginPortEntity().getPortName() : null
        );

        eventRepository.save(creationEvent);
    }

    // ============================================
    // UPDATE OPERATIONS - USING HELPERS
    // ============================================

    @Override
    @Transactional
    @CacheEvict(value = "trackings", allEntries = true)
    public TrackingResponse updateTracking(UUID id, UpdateTrackingRequest request) {
        log.info("Updating tracking: {}", id);

        TrackingContainer tracking = trackingRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException(
                ErrorCode.TRACKING_NOT_FOUND,
                "Tracking not found with id: " + id
            ));

        checkUserHasAccessToTracking(tracking);

        // Update basic fields
        trackingMapper.updateEntityFromRequest(request, tracking);

        // ✅ USE HELPER - Update ports if provided
        if (request.getOriginPort() != null) {
            Port originPort = locationHelper.resolvePort(request.getOriginPort(), "origin");
            if (originPort != null) {
                tracking.setOriginPortEntity(originPort);
            }
        }

        if (request.getDestinationPort() != null) {
            Port destinationPort = locationHelper.resolvePort(
                request.getDestinationPort(),
                "destination"
            );
            if (destinationPort != null) {
                tracking.setDestinationPortEntity(destinationPort);
            }
        }

        // Update locations if provided
        if (request.getLocationIds() != null) {
            UUID primaryLocationId = request.getPrimaryLocationId() != null ?
                request.getPrimaryLocationId() :
                tracking.getTrackingLocations().stream()
                    .filter(TrackingLocation::getIsPrimary)
                    .findFirst()
                    .map(tl -> tl.getLocation().getId())
                    .orElse(null);

            handleTrackingLocations(tracking, primaryLocationId, request.getLocationIds());
        }

        TrackingContainer updatedTracking = trackingRepository.save(tracking);

        // Recalculate progress
        progressUpdateService.calculateAndPersistProgress(updatedTracking);

        log.info("✅ Tracking updated: {} | Origin: {} | Destination: {}",
            id,
            updatedTracking.getOriginPortEntity() != null ?
                updatedTracking.getOriginPortEntity().getPortName() : "N/A",
            updatedTracking.getDestinationPortEntity() != null ?
                updatedTracking.getDestinationPortEntity().getPortName() : "N/A"
        );

        TrackingResponse response = trackingMapper.toResponse(updatedTracking);
        response.setUnresolvedAlertsCount(alertRepository.countUnresolvedByTrackingId(id));

        return response;
    }

    @Override
    @Transactional
    public TrackingResponse refreshTracking(UUID id) {
        log.info("🔄 Refreshing tracking: {}", id);

        TrackingContainer tracking = trackingRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException(
                ErrorCode.TRACKING_NOT_FOUND,
                "Tracking not found with id: " + id
            ));

        checkUserHasAccessToTracking(tracking);

        // Check if should fetch from carrier
        boolean shouldFetchFromCarrier = carrierProperties.getIntegration().getFetchOnRefresh();

        if (shouldFetchFromCarrier && tracking.getCarrier().getApiEnabled()) {
            log.info("🌐 Carrier fetch enabled - fetching fresh data from carrier API");

            try {
                StandardizedTrackingData newData = carrierIntegrationService
                    .fetchTrackingData(
                        tracking.getTrackingNumber(),
                        tracking.getCarrier().getId()
                    );

                if (newData.getDataAvailable()) {
                    updateTrackingWithCarrierData(tracking, newData);

                    // Recalculate progress after refresh
                    progressUpdateService.calculateAndPersistProgress(tracking);

                    tracking.setCarrierIntegrationPending(false);
                    tracking.setFailedPollAttempts(0);
                    tracking.setLastPollError(null);

                    log.info("✅ Successfully refreshed from carrier API");
                } else {
                    log.warn("⚠️ No data available from carrier");
                }
            } catch (Exception ex) {
                log.error("❌ Failed to refresh from carrier", ex);
                tracking.setLastPollError(ex.getMessage());
                tracking.setFailedPollAttempts(tracking.getFailedPollAttempts() + 1);
            }

            tracking.setLastPollAt(LocalDateTime.now());
            trackingRepository.save(tracking);
        } else {
            log.info("💾 Carrier fetch disabled - returning data from database only");
            tracking = trackingRepository.findById(id).orElseThrow();
        }

        TrackingResponse response = trackingMapper.toResponse(tracking);
        response.setUnresolvedAlertsCount(alertRepository.countUnresolvedByTrackingId(id));

        return response;
    }

    /**
     * ✅ Update tracking with carrier data - USING HELPERS
     */
    private void updateTrackingWithCarrierData(
        TrackingContainer tracking,
        StandardizedTrackingData data
    ) {
        if (data.getCurrentLocation() != null) {
            tracking.setCurrentLocation(data.getCurrentLocation());
        }

        // ✅ USE HELPER - Update location
        if (data.getCurrentLocationCode() != null || data.getCurrentLocation() != null) {
            try {
                locationHelper.updateCurrentLocation(
                    tracking,
                    data.getCurrentLocationCode(),
                    data.getCurrentLocation()
                );
            } catch (Exception e) {
                log.error("❌ Failed to update current location", e);
            }
        }

        // Update ETA if provided
        if (data.getEstimatedArrival() != null) {
            tracking.setCurrentEta(data.getEstimatedArrival());
            if (tracking.getOriginalEta() == null) {
                tracking.setOriginalEta(data.getEstimatedArrival());
                log.info("📅 Set original ETA from carrier: {}",
                    data.getEstimatedArrival());
            }
        }

        // ✅ USE HELPER - Update lifecycle state with validation
        if (data.getSuggestedLifecycleState() != null) {
            stateTransitionHelper.transitionToState(
                tracking,
                data.getSuggestedLifecycleState()
            );
        }

        // Store raw response
        if (data.getRawData() != null) {
            tracking.setLastRawResponse(data.getRawData());
        }
    }

    // ============================================
    // STATE CHANGE OPERATIONS - USING HELPERS
    // ============================================

    @Override
    @Transactional
    @CacheEvict(value = "trackings", allEntries = true)
    public TrackingResponse pauseTracking(UUID id, String pauseReason) {
        log.info("Pausing tracking: {}", id);

        TrackingContainer tracking = trackingRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException(
                ErrorCode.TRACKING_NOT_FOUND,
                "Tracking not found with id: " + id
            ));

        checkUserHasAccessToTracking(tracking);

        tracking.setSystemState(SystemState.TRACKING_PAUSED);
        tracking.setPauseReason(pauseReason);

        TrackingContainer updatedTracking = trackingRepository.save(tracking);

        log.info("Tracking paused successfully: {}", id);

        TrackingResponse response = trackingMapper.toResponse(updatedTracking);
        response.setUnresolvedAlertsCount(alertRepository.countUnresolvedByTrackingId(id));

        return response;
    }

    @Override
    @Transactional
    @CacheEvict(value = "trackings", allEntries = true)
    public TrackingResponse resumeTracking(UUID id) {
        log.info("▶️ Resuming tracking: {}", id);

        TrackingContainer tracking = trackingRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException(
                ErrorCode.TRACKING_NOT_FOUND,
                "Tracking not found with id: " + id
            ));

        checkUserHasAccessToTracking(tracking);

        tracking.setSystemState(SystemState.TRACKING_ACTIVE);
        tracking.setPauseReason(null);
        tracking.setNextPollAt(LocalDateTime.now()); // Immediate poll

        TrackingContainer updatedTracking = trackingRepository.save(tracking);

        log.info("✅ Tracking resumed, scheduled for immediate poll: {}", id);

        TrackingResponse response = trackingMapper.toResponse(updatedTracking);
        response.setUnresolvedAlertsCount(alertRepository.countUnresolvedByTrackingId(id));
        return response;
    }

    @Override
    @Transactional
    @CacheEvict(value = "trackings", allEntries = true)
    public TrackingResponse completeTracking(UUID id, String completionNotes) {
        log.info("Completing tracking: {}", id);

        TrackingContainer tracking = trackingRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException(
                ErrorCode.TRACKING_NOT_FOUND,
                "Tracking not found with id: " + id
            ));

        checkUserHasAccessToTracking(tracking);

        tracking.setCompletedAt(LocalDateTime.now());
        tracking.setCompletionNotes(completionNotes);
        tracking.setSystemState(SystemState.TRACKING_COMPLETED);

        // ✅ USE HELPER - Validated transition
        stateTransitionHelper.transitionToState(tracking, LifecycleState.DELIVERED);

        TrackingContainer updatedTracking = trackingRepository.save(tracking);

        // Force progress to 100% and trigger completion notification
        progressUpdateService.calculateAndPersistProgress(updatedTracking);

        log.info("Tracking completed successfully: {}", id);

        TrackingResponse response = trackingMapper.toResponse(updatedTracking);
        response.setUnresolvedAlertsCount(alertRepository.countUnresolvedByTrackingId(id));

        return response;
    }

    // ============================================
    // DELETE OPERATIONS
    // ============================================

    @Override
    @Transactional
    @CacheEvict(value = "trackings", allEntries = true)
    public void deleteTracking(UUID id) {
        log.info("Deleting tracking: {}", id);

        TrackingContainer tracking = trackingRepository.findById(id)
            .orElseThrow(() -> new ResourceNotFoundException(
                ErrorCode.TRACKING_NOT_FOUND,
                "Tracking not found with id: " + id
            ));

        checkUserHasAccessToTracking(tracking);

        tracking.softDelete();
        trackingRepository.save(tracking);

        log.info("Tracking deleted successfully: {}", id);
    }

    // ============================================
    // BULK OPERATIONS
    // ============================================

    @Override
    @Transactional
    @CacheEvict(value = "trackings", allEntries = true)
    public void bulkUpdateTrackings(List<UUID> trackingIds, UpdateTrackingRequest request) {
        log.info("Bulk updating {} trackings", trackingIds.size());

        for (UUID id : trackingIds) {
            try {
                updateTracking(id, request);
            } catch (Exception ex) {
                log.error("Failed to update tracking: {}", id, ex);
            }
        }

        log.info("Bulk update completed");
    }

    @Override
    @Transactional
    @CacheEvict(value = "trackings", allEntries = true)
    public void bulkDeleteTrackings(List<UUID> trackingIds) {
        log.info("Bulk deleting {} trackings", trackingIds.size());

        for (UUID id : trackingIds) {
            try {
                deleteTracking(id);
            } catch (Exception ex) {
                log.error("Failed to delete tracking: {}", id, ex);
            }
        }

        log.info("Bulk delete completed");
    }

    // ============================================
    // ALERT OPERATIONS
    // ============================================

    @Override
    @Transactional(readOnly = true)
    public List<TrackingAlertResponse> getActiveAlerts(Integer limit) {
        log.debug("Fetching active alerts");

        List<UUID> locationIds = getEffectiveLocationIds(null);
        List<TrackingAlert> alerts = alertRepository.findUnresolvedByLocationIds(locationIds);

        if (limit != null && limit > 0 && alerts.size() > limit) {
            alerts = alerts.subList(0, limit);
        }

        List<TrackingAlertResponse> responses = alertMapper.toResponseList(alerts);
        enrichAlertsWithReadStatus(responses);

        return responses;
    }

    @Override
    @Transactional
    public void resolveAlert(UUID alertId) {
        log.info("Resolving alert: {}", alertId);

        TrackingAlert alert = alertRepository.findById(alertId)
            .orElseThrow(() -> new ResourceNotFoundException(
                ErrorCode.ALERT_NOT_FOUND,
                "Alert not found with id: " + alertId
            ));

        checkUserHasAccessToTracking(alert.getTracking());

        User currentUser = getCurrentUser();
        alert.resolve(currentUser);

        alertRepository.save(alert);

        log.info("Alert resolved successfully: {}", alertId);
    }

    @Override
    @Transactional
    public void markAlertAsRead(UUID alertId) {
        log.debug("Marking alert as read: {}", alertId);

        TrackingAlert alert = alertRepository.findById(alertId)
            .orElseThrow(() -> new ResourceNotFoundException(
                ErrorCode.ALERT_NOT_FOUND,
                "Alert not found with id: " + alertId
            ));

        checkUserHasAccessToTracking(alert.getTracking());

        User currentUser = getCurrentUser();

        if (!userAlertReadRepository.existsByUserIdAndAlertId(
            currentUser.getId(),
            alertId
        )) {
            UserAlertRead read = new UserAlertRead();
            read.setUser(currentUser);
            read.setAlert(alert);
            userAlertReadRepository.save(read);

            log.debug("Alert marked as read: {}", alertId);
        }
    }

    // ============================================
    // HELPER METHODS - LOCATION MANAGEMENT
    // ============================================

    private void handleTrackingLocations(
        TrackingContainer tracking,
        UUID primaryLocationId,
        List<UUID> locationIds
    ) {
        Set<UUID> existingLocationIds = tracking.getTrackingLocations().stream()
            .map(tl -> tl.getLocation().getId())
            .collect(Collectors.toSet());

        Set<UUID> newLocationIds = new HashSet<>();
        if (primaryLocationId != null) {
            newLocationIds.add(primaryLocationId);
        }
        if (!CollectionUtils.isEmpty(locationIds)) {
            newLocationIds.addAll(locationIds);
        }

        // Remove old locations
        tracking.getTrackingLocations().removeIf(
            tl -> !newLocationIds.contains(tl.getLocation().getId())
        );

        // Add new locations
        for (UUID locationId : newLocationIds) {
            if (!existingLocationIds.contains(locationId)) {
                Location location = locationRepository.findById(locationId)
                    .orElseThrow(() -> new ResourceNotFoundException(
                        ErrorCode.LOCATION_NOT_FOUND,
                        "Location not found with id: " + locationId
                    ));

                TrackingLocation trackingLocation = new TrackingLocation();
                trackingLocation.setTracking(tracking);
                trackingLocation.setLocation(location);
                trackingLocation.setIsPrimary(locationId.equals(primaryLocationId));

                tracking.getTrackingLocations().add(trackingLocation);
            }
        }
    }

    private List<UUID> getEffectiveLocationIds(List<UUID> requestedLocationIds) {
        if (SecurityUtils.isAdmin() && !CollectionUtils.isEmpty(requestedLocationIds)) {
            return requestedLocationIds != null ?
                requestedLocationIds : Collections.emptyList();
        }

        User currentUser = getCurrentUser();
        Set<UUID> userLocationIds = currentUser.getUserLocations().stream()
            .map(ul -> ul.getLocation().getId())
            .collect(Collectors.toSet());

        if (requestedLocationIds != null && !requestedLocationIds.isEmpty()) {
            return requestedLocationIds.stream()
                .filter(userLocationIds::contains)
                .collect(Collectors.toList());
        }

        return new ArrayList<>(userLocationIds);
    }

    // ============================================
    // HELPER METHODS - AUTHORIZATION
    // ============================================

    private User getCurrentUser() {
        UUID userId = SecurityUtils.getCurrentUserId()
            .orElseThrow(() -> new ValidationException(
                ErrorCode.UNAUTHORIZED_ACCESS,
                Map.of("user", "User authentication required")
            ));

        return userRepository.findById(userId)
            .orElseThrow(() -> new ResourceNotFoundException(
                ErrorCode.USER_NOT_FOUND,
                "User not found with id: " + userId
            ));
    }

    private void checkUserHasAccessToTracking(TrackingContainer tracking) {
        if (SecurityUtils.isAdmin()) {
            return;
        }

        User currentUser = getCurrentUser();

        Set<UUID> userLocationIds = currentUser.getUserLocations().stream()
            .map(ul -> ul.getLocation().getId())
            .collect(Collectors.toSet());

        Set<UUID> trackingLocationIds = tracking.getTrackingLocations().stream()
            .map(tl -> tl.getLocation().getId())
            .collect(Collectors.toSet());

        boolean hasAccess = userLocationIds.stream()
            .anyMatch(trackingLocationIds::contains);

        if (!hasAccess) {
            throw new ValidationException(
                ErrorCode.UNAUTHORIZED_ACCESS,
                Map.of("tracking", "You don't have access to this tracking")
            );
        }
    }

    // ============================================
    // HELPER METHODS - ENRICHMENT
    // ============================================

    private void enrichWithAlertsCount(List<TrackingResponse> responses) {
        for (TrackingResponse response : responses) {
            long count = alertRepository.countUnresolvedByTrackingId(response.getId());
            response.setUnresolvedAlertsCount(count);
        }
    }

    private void enrichAlertsWithReadStatus(List<TrackingAlertResponse> alerts) {
        if (alerts.isEmpty()) {
            return;
        }

        User currentUser = getCurrentUser();
        List<UUID> readAlertIds = userAlertReadRepository
            .findReadAlertIdsByUserId(currentUser.getId());

        Set<UUID> readSet = new HashSet<>(readAlertIds);

        for (TrackingAlertResponse alert : alerts) {
            alert.setIsRead(readSet.contains(alert.getId()));
        }
    }

    // ============================================
    // SUMMARY GENERATION
    // ============================================

    private TrackingDetailResponse.TrackingSummary generateTrackingSummary(
        TrackingContainer tracking,
        List<TrackingEvent> events,
        List<TrackingAlert> alerts
    ) {
        String statusMessage = generateStatusMessage(tracking);

        String lastEvent = events.isEmpty() ?
            "No events yet" :
            String.format("%s at %s",
                events.get(0).getDescription(),
                events.get(0).getLocationName() != null ?
                    events.get(0).getLocationName() : "unknown location"
            );

        String nextExpectedAction = determineNextExpectedAction(tracking);
        String arrivalWindow = formatArrivalWindow(tracking);
        List<String> keyPorts = extractKeyPorts(tracking, events);
        String vesselInfo = extractVesselInfo(tracking);

        boolean hasIssues = alerts.stream().anyMatch(a -> !a.getResolved());
        String issuesSummary = null;

        if (hasIssues) {
            long criticalCount = alerts.stream()
                .filter(a -> !a.getResolved() && a.getSeverity() == AlertSeverity.CRITICAL)
                .count();

            long warningCount = alerts.stream()
                .filter(a -> !a.getResolved() && a.getSeverity() == AlertSeverity.WARNING)
                .count();

            issuesSummary = String.format("%d critical, %d warnings",
                criticalCount, warningCount);
        }

        return TrackingDetailResponse.TrackingSummary.builder()
            .statusMessage(statusMessage)
            .lastEvent(lastEvent)
            .nextExpectedAction(nextExpectedAction)
            .arrivalWindow(arrivalWindow)
            .keyPorts(keyPorts)
            .vesselInfo(vesselInfo)
            .hasIssues(hasIssues)
            .issuesSummary(issuesSummary)
            .build();
    }

    private String generateStatusMessage(TrackingContainer tracking) {
        switch (tracking.getLifecycleState()) {
            case DELIVERED:
                return "✅ Container delivered successfully";
            case OUT_FOR_DELIVERY:
                return "🚚 Out for delivery - arriving soon";
            case ARRIVED_AT_PORT:
                return "🏢 Arrived at destination port";
            case IN_TRANSIT:
                return "🌊 Container in transit";
            case DEPARTED:
                return "⛴️ Container departed from origin";
            case LOADED:
                return "📦 Container loaded on vessel";
            default:
                return "📋 Tracking active";
        }
    }

    private String determineNextExpectedAction(TrackingContainer tracking) {
        switch (tracking.getLifecycleState()) {
            case LOADED:
                return "Vessel departure from origin port";
            case DEPARTED:
            case IN_TRANSIT:
                return "Arrival at destination port";
            case ARRIVED_AT_PORT:
                return "Customs clearance";
            case CUSTOMS_CLEARANCE:
                return "Release for delivery";
            case OUT_FOR_DELIVERY:
                return "Final delivery";
            case DELIVERED:
                return "Tracking complete";
            default:
                return "Waiting for updates";
        }
    }

    private String formatArrivalWindow(TrackingContainer tracking) {
        if (tracking.getCurrentEta() == null) {
            return "Not available";
        }

        LocalDateTime eta = tracking.getCurrentEta();
        LocalDateTime now = LocalDateTime.now();

        if (eta.isBefore(now)) {
            return "Overdue";
        }

        long days = ChronoUnit.DAYS.between(now, eta);

        if (days == 0) {
            return "Today";
        } else if (days == 1) {
            return "Tomorrow";
        } else if (days <= 7) {
            return String.format("In %d days", days);
        } else {
            return eta.format(
                java.time.format.DateTimeFormatter.ofPattern("MMM dd, yyyy")
            );
        }
    }

    private List<String> extractKeyPorts(
        TrackingContainer tracking,
        List<TrackingEvent> events
    ) {
        Set<String> ports = new LinkedHashSet<>();

        if (tracking.getOriginPortEntity() != null) {
            ports.add(tracking.getOriginPortEntity().getPortName());
        }

        events.stream()
            .map(TrackingEvent::getLocationName)
            .filter(java.util.Objects::nonNull)
            .filter(loc -> !loc.isEmpty())
            .limit(5)
            .forEach(ports::add);

        if (tracking.getDestinationPortEntity() != null) {
            ports.add(tracking.getDestinationPortEntity().getPortName());
        }

        return new ArrayList<>(ports);
    }

    private String extractVesselInfo(TrackingContainer tracking) {
        Map<String, Object> config = tracking.getConfig();
        String vesselName = (String) config.get("vesselName");
        String voyageNumber = (String) config.get("voyageNumber");

        if (vesselName != null) {
            return voyageNumber != null ?
                String.format("%s (Voyage: %s)", vesselName, voyageNumber) :
                vesselName;
        }

        return "Not available";
    }

    @SuppressWarnings("unused")
    private ArrivalUrgency calculateArrivalUrgency(LocalDateTime eta) {
        if (eta == null) {
            return null;
        }

        LocalDateTime now = LocalDateTime.now();
        long hoursUntil = ChronoUnit.HOURS.between(now, eta);

        if (hoursUntil < 0) {
            // Past ETA
            return null;
        } else if (hoursUntil <= 48) {
            return ArrivalUrgency.IMMINENT;
        } else if (hoursUntil <= 168) { // 7 days
            return ArrivalUrgency.SOON;
        } else {
            return ArrivalUrgency.UPCOMING;
        }
    }
}
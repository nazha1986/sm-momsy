// TrackingPollingServiceImpl.java - VERSIONE REFACTORED CON HELPERS
package com.sm.oms.service.impl;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.scheduling.annotation.Async;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sm.oms.config.CarrierIntegrationProperties;
import com.sm.oms.domain.entity.Carrier;
import com.sm.oms.domain.entity.GeoLocation;
import com.sm.oms.domain.entity.PollingHistory;
import com.sm.oms.domain.entity.TrackingAlert;
import com.sm.oms.domain.entity.TrackingContainer;
import com.sm.oms.domain.entity.enums.AlertSeverity;
import com.sm.oms.domain.entity.enums.AlertType;
import com.sm.oms.domain.entity.enums.LifecycleState;
import com.sm.oms.domain.entity.enums.SystemState;
import com.sm.oms.domain.repository.PollingHistoryRepository;
import com.sm.oms.domain.repository.TrackingAlertRepository;
import com.sm.oms.domain.repository.TrackingContainerRepository;
import com.sm.oms.integration.model.StandardizedTrackingData;
import com.sm.oms.service.AlertDetectionService;
import com.sm.oms.service.CarrierIntegrationService;
import com.sm.oms.service.NotificationDispatcherService;
import com.sm.oms.service.ProgressUpdateService;
import com.sm.oms.service.TrackingPollingService;
import com.sm.oms.service.helper.TrackingEventProcessor;
import com.sm.oms.service.helper.TrackingLocationHelper;
import com.sm.oms.service.helper.TrackingStateTransitionHelper;
import com.sm.oms.service.model.DetectedAlert;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class TrackingPollingServiceImpl implements TrackingPollingService {

    private final TrackingContainerRepository trackingRepository;
    private final TrackingAlertRepository alertRepository;
    private final PollingHistoryRepository pollingHistoryRepository;
    private final CarrierIntegrationService carrierIntegrationService;
    private final AlertDetectionService alertDetectionService;
    private final CarrierIntegrationProperties carrierProperties;
    private final NotificationDispatcherService notificationDispatcher;
    private final ProgressUpdateService progressUpdateService;

    // ✅ HELPERS
    private final TrackingLocationHelper locationHelper;
    private final TrackingStateTransitionHelper stateTransitionHelper;
    private final TrackingEventProcessor eventProcessor;

    // ============================================
    // SCHEDULED POLLING
    // ============================================

    /**
     * ✅ Scheduler that respects next_poll_at configuration
     * Runs every 5 minutes but only processes trackings that are ready
     */
    @Scheduled(
        fixedDelayString = "${polling.scheduling.fixed-delay:300000}",
        initialDelayString = "${polling.scheduling.initial-delay:60000}"
    )
    public void scheduledPolling() {
        log.info("🔄 Starting scheduled polling check at {}", LocalDateTime.now());
        try {
            pollDueTrackings();
        } catch (Exception ex) {
            log.error("❌ Error during scheduled polling", ex);
        }
    }

    @Override
    @Transactional
    public void pollDueTrackings() {
        LocalDateTime now = LocalDateTime.now();
        List<TrackingContainer> dueTrackings = trackingRepository.findDueForPolling(now);

        log.info("📦 Found {} trackings due for polling (next_poll_at <= {})",
            dueTrackings.size(), now);

        if (dueTrackings.isEmpty()) {
            log.debug("✓ No trackings due for polling at this time");
            return;
        }

        // Force Hibernate to load carriers
        dueTrackings.forEach(tracking -> {
            Carrier carrier = tracking.getCarrier();
            carrier.getCode(); // Touch a property to initialize
        });

        // Group by carrier for rate limiting
        Map<UUID, List<TrackingContainer>> byCarrier = dueTrackings.stream()
            .collect(Collectors.groupingBy(t -> t.getCarrier().getId()));

        for (Map.Entry<UUID, List<TrackingContainer>> entry : byCarrier.entrySet()) {
            List<TrackingContainer> trackings = entry.getValue();
            String carrierCode = trackings.get(0).getCarrier().getCode();

            log.info("🚢 Polling {} trackings for carrier: {} ({})",
                trackings.size(), carrierCode, entry.getKey());

            // Poll async
            pollCarrierTrackingsAsync(trackings);
        }
    }

    @Async("taskExecutor")
    public void pollCarrierTrackingsAsync(List<TrackingContainer> trackings) {
        for (TrackingContainer tracking : trackings) {
            try {
                pollTracking(tracking.getId());

                // Delay between requests to respect rate limits
                Thread.sleep(1000);
            } catch (InterruptedException ex) {
                Thread.currentThread().interrupt();
                log.error("⚠️ Polling interrupted for tracking: {}", tracking.getId());
                break;
            } catch (Exception ex) {
                log.error("❌ Error polling tracking: {}", tracking.getId(), ex);
            }
        }
    }

    // ============================================
    // CORE POLLING LOGIC
    // ============================================

    @Override
    @Transactional
    public void pollTracking(UUID trackingId) {
        log.info("🔍 Polling tracking: {}", trackingId);
        long startTime = System.currentTimeMillis();

        TrackingContainer tracking = trackingRepository.findByIdWithCarrier(trackingId)
            .orElseThrow(() -> new RuntimeException("Tracking not found: " + trackingId));

        Carrier carrier = tracking.getCarrier();

        if (!shouldPoll(tracking)) {
            log.debug("⏭️ Skipping poll for tracking: {}", tracking.getTrackingNumber());
            return;
        }

        // ✅ Check if tracking expired
        if (tracking.isExpired() && tracking.getSystemState() != SystemState.TRACKING_COMPLETED) {
            log.warn("⏰ Tracking expired: {}", tracking.getTrackingNumber());
            tracking.setSystemState(SystemState.TRACKING_COMPLETED);
            tracking.setPauseReason(String.format(
                "Tracking expired: max duration of %d days reached",
                extractMaxDurationDays(tracking.getConfig())
            ));
            tracking.setLastPollAt(LocalDateTime.now());
            trackingRepository.save(tracking);
            createExpirationAlert(tracking);
            return;
        }

        try {
            StandardizedTrackingData newData = carrierIntegrationService.fetchTrackingData(
                tracking.getTrackingNumber(),
                carrier.getId()
            );

            long responseTime = System.currentTimeMillis() - startTime;

            if (!validateTrackingNumberMatch(tracking.getTrackingNumber(), newData)) {
                log.warn("⚠️ Tracking number mismatch");
                handlePollingFailure(tracking, responseTime, "Tracking number mismatch");
                return;
            }

            if (!newData.getDataAvailable()) {
                log.warn("⚠️ No data available from carrier");
                recordPollingHistory(tracking, true, responseTime, false, "No data available");
                tracking.setLastPollAt(LocalDateTime.now());
                tracking.setCarrierIntegrationPending(true);
                updateNextPollTime(tracking);
                trackingRepository.save(tracking);
                return;
            }

            boolean hasChanges = processTrackingData(tracking, newData);

            recordPollingHistory(tracking, true, responseTime, hasChanges, null);
            tracking.setFailedPollAttempts(0);
            tracking.setLastPollError(null);
            tracking.setCarrierIntegrationPending(false);

            log.info("✅ Successfully polled tracking: {} (hasChanges: {})",
                tracking.getTrackingNumber(), hasChanges);

        } catch (Exception ex) {
            log.error("❌ Failed to poll tracking: {}", tracking.getTrackingNumber(), ex);
            long responseTime = System.currentTimeMillis() - startTime;
            handlePollingFailure(tracking, responseTime, ex.getMessage());
        } finally {
            tracking.setLastPollAt(LocalDateTime.now());
            updateNextPollTime(tracking);
            trackingRepository.save(tracking);
        }
    }

    private void handlePollingFailure(
        TrackingContainer tracking,
        long responseTime,
        String errorMessage
    ) {
        recordPollingHistory(tracking, false, responseTime, false, errorMessage);

        // Increment failed attempts
        int attempts = tracking.getFailedPollAttempts() + 1;
        tracking.setFailedPollAttempts(attempts);
        tracking.setLastPollError(errorMessage);

        log.warn("⚠️ Polling failure #{} for tracking: {}",
            attempts, tracking.getTrackingNumber());

        // After 3 failures, create alert
        if (attempts >= 3) {
            createPollingErrorAlert(tracking, attempts);
        }

        // After 5 failures, pause tracking
        if (attempts >= 5) {
            log.warn("⛔ Too many failures ({}) for tracking: {}. Pausing.",
                attempts, tracking.getTrackingNumber());
            tracking.setSystemState(SystemState.NO_DATA_AVAILABLE);
            tracking.setPauseReason(String.format(
                "Automatic pause after %d consecutive polling failures: %s",
                attempts, errorMessage
            ));
        }
    }

    // ============================================
    // VALIDATION METHODS
    // ============================================

    /**
     * ✅ Validates that received data matches requested tracking number
     */
    private boolean validateTrackingNumberMatch(
        String requestedTrackingNumber,
        StandardizedTrackingData receivedData
    ) {
        if (receivedData == null || !receivedData.getDataAvailable()) {
            return true;
        }

        if (receivedData.getTrackingNumber() != null) {
            String normalized1 = requestedTrackingNumber.trim().toUpperCase();
            String normalized2 = receivedData.getTrackingNumber().trim().toUpperCase();

            if (!normalized1.equals(normalized2)) {
                log.warn("❌ Tracking number mismatch! Requested: {}, Received: {}",
                    normalized1, normalized2);
                return false;
            }
        }

        return true;
    }

    // ============================================
    // DATA PROCESSING - USING HELPERS
    // ============================================

    private boolean processTrackingData(
        TrackingContainer tracking,
        StandardizedTrackingData newData
    ) {
        boolean hasChanges = false;
        int newEventsCount = 0;

        // Track old state for notifications
        LifecycleState oldLifecycleState = tracking.getLifecycleState();

        if (!newData.getDataAvailable()) {
            log.warn("⚠️ No data available from carrier for: {}",
                tracking.getTrackingNumber());
            return false;
        }

        // 1. Update location string
        if (newData.getCurrentLocation() != null &&
            !newData.getCurrentLocation().equals(tracking.getCurrentLocation())) {

            log.info("📍 Location changed for {}: {} -> {}",
                tracking.getTrackingNumber(),
                tracking.getCurrentLocation(),
                newData.getCurrentLocation());

            tracking.setCurrentLocation(newData.getCurrentLocation());
            hasChanges = true;
        }

        // 2. ✅ USE HELPER - Update current location entity
        if (newData.getCurrentLocationCode() != null || newData.getCurrentLocation() != null) {
            boolean locationUpdated = locationHelper.updateCurrentLocation(
                tracking,
                newData.getCurrentLocationCode(),
                newData.getCurrentLocation()
            );
            hasChanges = hasChanges || locationUpdated;
        }

        // 3. Handle ETA
        if (newData.getEstimatedArrival() != null) {
            LocalDateTime newEta = newData.getEstimatedArrival();

            if (tracking.getOriginalEta() == null) {
                tracking.setOriginalEta(newEta);
                log.info("📅 Set original ETA for {}: {}",
                    tracking.getTrackingNumber(), newEta);
            }

            if (!newEta.equals(tracking.getCurrentEta())) {
                log.info("📅 ETA changed for {}: {} -> {}",
                    tracking.getTrackingNumber(),
                    tracking.getCurrentEta(),
                    newEta);

                tracking.setCurrentEta(newEta);

                if (tracking.getOriginalEta() != null) {
                    long delay = ChronoUnit.DAYS.between(tracking.getOriginalEta(), newEta);
                    tracking.setDelayDays((int) delay);
                }

                hasChanges = true;
            }
        }

        // 4. ✅ USE HELPERS - Update lifecycle state with location logic
        if (newData.getSuggestedLifecycleState() != null) {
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
                newData.getSuggestedLifecycleState());

            LifecycleState finalState = stateTransitionHelper.determineLifecycleStateByLocation(
                newData.getSuggestedLifecycleState(),
                atOrigin,
                atDestination,
                tracking.getLifecycleState()
            );

            if (finalState != tracking.getLifecycleState()) {
                log.info("🔄 Lifecycle state changed for {}: {} -> {}",
                    tracking.getTrackingNumber(),
                    tracking.getLifecycleState(),
                    finalState);

                stateTransitionHelper.transitionToState(tracking, finalState);
                hasChanges = true;
            }
        }

        // 5. Extract container load datetime
        if (tracking.getContainerLoadDatetime() == null ||
            tracking.getContainerLoadDatetime().isAfter(LocalDateTime.now().minusMinutes(5))) {

            LocalDateTime loadDatetime = extractContainerLoadDatetime(newData);
            if (loadDatetime != null) {
                tracking.setContainerLoadDatetime(loadDatetime);
                log.info("📦 Set container load datetime from carrier data: {}", loadDatetime);
                hasChanges = true;
            }
        }

        // 6. Update vessel info
        if (newData.getVesselName() != null) {
            Map<String, Object> config = new HashMap<>(tracking.getConfig());
            config.put("vesselName", newData.getVesselName());
            if (newData.getVoyageNumber() != null) {
                config.put("voyageNumber", newData.getVoyageNumber());
            }
            tracking.setConfig(config);
            hasChanges = true;
        }

        // 7. Store raw response
        if (newData.getRawData() != null) {
            tracking.setLastRawResponse(newData.getRawData());
        }

        // 8. ✅ USE HELPER - Process events with deduplication
        if (newData.getEvents() != null && !newData.getEvents().isEmpty()) {
            newEventsCount = eventProcessor.processEventsWithDeduplication(
                tracking,
                newData.getEvents()
            );
            hasChanges |= (newEventsCount > 0);
        }

        // 9. Detect and create alerts
        List<DetectedAlert> detectedAlerts = alertDetectionService.detectAlerts(tracking, newData);
        int alertsCreated = 0;

        if (!detectedAlerts.isEmpty()) {
            alertsCreated = createAlerts(tracking, detectedAlerts);
            hasChanges = true;
            log.info("🚨 Created {} new alerts for: {}",
                alertsCreated, tracking.getTrackingNumber());
        }

        // 10. Calculate and persist progress
        if (hasChanges || newEventsCount > 0) {
            log.debug("📊 Calculating progress after data update...");
            progressUpdateService.calculateAndPersistProgress(tracking);
        }

        // 11. Send notifications
        if (hasChanges) {
            sendPollingNotifications(
                tracking,
                newData,
                newEventsCount,
                alertsCreated,
                oldLifecycleState
            );
        }

        return hasChanges;
    }

    /**
     * ✅ Extract container load datetime from earliest relevant event
     */
    private LocalDateTime extractContainerLoadDatetime(StandardizedTrackingData data) {
        if (data.getEvents() == null || data.getEvents().isEmpty()) {
            return null;
        }

        return data.getEvents().stream()
            .filter(e ->
                e.getEventType() == com.sm.oms.domain.entity.enums.EventType.DEPARTED ||
                e.getEventType() == com.sm.oms.domain.entity.enums.EventType.LOADED ||
                (e.getDescription() != null && (
                    e.getDescription().toLowerCase().contains("loaded") ||
                    e.getDescription().toLowerCase().contains("export")
                ))
            )
            .map(StandardizedTrackingData.StandardizedEvent::getEventTimestamp)
            .filter(java.util.Objects::nonNull)
            .min(LocalDateTime::compareTo)
            .orElse(null);
    }

    private int createAlerts(TrackingContainer tracking, List<DetectedAlert> detectedAlerts) {
        int created = 0;

        for (DetectedAlert detected : detectedAlerts) {
            List<TrackingAlert> existingAlerts = alertRepository
                .findUnresolvedByTrackingId(tracking.getId());

            boolean similarExists = existingAlerts.stream()
                .anyMatch(a -> a.getAlertType() == detected.getAlertType() && !a.getResolved());

            if (similarExists) {
                continue;
            }

            TrackingAlert alert = new TrackingAlert();
            alert.setTracking(tracking);
            alert.setAlertType(detected.getAlertType());
            alert.setSeverity(detected.getSeverity());
            alert.setTitle(detected.getTitle());
            alert.setMessage(detected.getMessage());
            alert.setImpact(detected.getImpact());
            alert.setDaysUntilArrival(detected.getDaysUntilArrival());
            alert.setResolved(false);

            alertRepository.save(alert);
            created++;

            log.info("🚨 Alert created: {} - {} ({})",
                tracking.getTrackingNumber(),
                detected.getTitle(),
                detected.getSeverity());
        }

        return created;
    }

    /**
     * Send notifications after polling
     */
    private void sendPollingNotifications(
        TrackingContainer tracking,
        StandardizedTrackingData newData,
        int newEventsCount,
        int alertsCreated,
        LifecycleState oldLifecycleState
    ) {
        log.info("📧 Checking notification triggers for polling: {}",
            tracking.getTrackingNumber());

        if (!notificationDispatcher.shouldNotify(tracking)) {
            log.debug("Notifications not enabled for tracking: {}",
                tracking.getTrackingNumber());
            return;
        }

        Map<String, Object> config = tracking.getConfig();
        if (config == null || !config.containsKey("notifications")) {
            return;
        }

        @SuppressWarnings("unchecked")
        Map<String, Object> notifConfig = (Map<String, Object>) config.get("notifications");

        @SuppressWarnings("unchecked")
        Map<String, Boolean> triggers = (Map<String, Boolean>) notifConfig.get("triggers");

        if (triggers == null) {
            triggers = new HashMap<>();
        }

        boolean statusChanged = newData.getSuggestedLifecycleState() != null &&
            newData.getSuggestedLifecycleState() != oldLifecycleState;

        // Send unified update notification
        boolean allUpdatesEnabled = triggers.getOrDefault("allUpdates", false);
        boolean statusChangeEnabled = triggers.getOrDefault("statusChange", false);

        if ((allUpdatesEnabled && newEventsCount > 0) ||
            (statusChangeEnabled && statusChanged)) {

        	notificationDispatcher.notifyStatusChange(
        		    tracking,
        		    oldLifecycleState != null ? oldLifecycleState.name() : null,
        		    newData.getSuggestedLifecycleState() != null ?
        		        newData.getSuggestedLifecycleState().name() : null,
        		    newEventsCount
        		);
        }

        // Send alert notifications for critical/error alerts only
        boolean alertsEnabled = triggers.getOrDefault("alerts", true);
        if (alertsEnabled && alertsCreated > 0) {
            List<TrackingAlert> persistedAlerts = alertRepository
                .findUnresolvedByTrackingId(tracking.getId());

            for (TrackingAlert alert : persistedAlerts) {
                // Skip INFO severity alerts
                if (alert.getSeverity() == AlertSeverity.INFO) {
                    continue;
                }

                try {
                    notificationDispatcher.notifyAlert(alert);
                } catch (Exception ex) {
                    log.error("Failed to send alert notification", ex);
                }
            }
        }

        // Send ETA imminent notification
        boolean etaImminentEnabled = triggers.getOrDefault("etaImminent", false);
        if (etaImminentEnabled && tracking.getCurrentEta() != null) {
            LocalDateTime now = LocalDateTime.now();
            long hoursUntil = ChronoUnit.HOURS.between(now, tracking.getCurrentEta());

            if (hoursUntil > 0 && hoursUntil <= 48 &&
                tracking.getProgressPercentage() != null &&
                tracking.getProgressPercentage() >= 80) {

                int daysUntil = (int) ChronoUnit.DAYS.between(now, tracking.getCurrentEta());

                // Check if not already sent recently
                List<TrackingAlert> recentAlerts = alertRepository.findRecentByType(
                    AlertType.ARRIVAL_IMMINENT,
                    now.minusHours(24)
                );

                boolean alreadySentRecently = recentAlerts.stream()
                    .anyMatch(a -> a.getTracking().getId().equals(tracking.getId()));

                if (!alreadySentRecently) {
                    try {
                        notificationDispatcher.notifyArrivingSoon(tracking, daysUntil);
                    } catch (Exception ex) {
                        log.error("Failed to send arriving soon notification", ex);
                    }
                }
            }
        }
    }

    // ============================================
    // NEXT POLL TIME CALCULATION
    // ============================================

    @Override
    public LocalDateTime calculateNextPollTime(TrackingContainer tracking) {
        Map<String, Object> config = tracking.getConfig();
        Integer checkFrequency = (Integer) config.get("checkFrequency");

        if (checkFrequency == null) {
            checkFrequency = 6; // Default 6 hours
        }

        String carrierCode = tracking.getCarrier().getCode();
        Integer minFrequency = getCarrierMinFrequency(carrierCode);
        Integer maxFrequency = getCarrierMaxFrequency(carrierCode);

        checkFrequency = Math.max(minFrequency, Math.min(maxFrequency, checkFrequency));

        // Adaptive frequency
        checkFrequency = adjustFrequencyByLifecycleState(
            tracking.getLifecycleState(),
            checkFrequency
        );
        checkFrequency = adjustFrequencyByEtaProximity(
            tracking.getCurrentEta(),
            checkFrequency
        );

        // Increase frequency after failures
        if (tracking.getFailedPollAttempts() > 0) {
            checkFrequency = Math.max(minFrequency, checkFrequency / 2);
            log.debug("⚡ Increased poll frequency after failures to {} hours", checkFrequency);
        }

        LocalDateTime nextPoll = LocalDateTime.now().plusHours(checkFrequency);

        log.debug("⏰ Next poll for {} scheduled at {} (frequency: {} hours)",
            tracking.getTrackingNumber(), nextPoll, checkFrequency);

        return nextPoll;
    }

    private void updateNextPollTime(TrackingContainer tracking) {
        tracking.setNextPollAt(calculateNextPollTime(tracking));
    }

    private int adjustFrequencyByLifecycleState(LifecycleState state, int baseFrequency) {
        switch (state) {
            case CUSTOMS_CLEARANCE:
            case OUT_FOR_DELIVERY:
                return Math.max(1, baseFrequency / 2);
            case ARRIVED_AT_PORT:
                return Math.max(2, baseFrequency - 2);
            case IN_TRANSIT:
            case LOADED:
                return baseFrequency;
            case DELIVERED:
            case CANCELLED:
            case LOST:
                return 24;
            default:
                return baseFrequency;
        }
    }

    private int adjustFrequencyByEtaProximity(LocalDateTime eta, int baseFrequency) {
        if (eta == null) {
            return baseFrequency;
        }

        LocalDateTime now = LocalDateTime.now();
        long hoursUntilEta = ChronoUnit.HOURS.between(now, eta);

        if (hoursUntilEta < 0) {
            return Math.max(1, baseFrequency / 2);
        } else if (hoursUntilEta < 48) {
            return Math.max(1, baseFrequency / 3);
        } else if (hoursUntilEta < 168) {
            return Math.max(2, baseFrequency / 2);
        } else {
            return baseFrequency;
        }
    }

    private Integer getCarrierMinFrequency(String carrierCode) {
        switch (carrierCode) {
            case "MAEU":
                return carrierProperties.getMaersk().getPolling().getMinFrequencyHours();
            case "MSCU":
                return carrierProperties.getMsc().getPolling().getMinFrequencyHours();
            default:
                return 1;
        }
    }

    private Integer getCarrierMaxFrequency(String carrierCode) {
        switch (carrierCode) {
            case "MAEU":
                return carrierProperties.getMaersk().getPolling().getMaxFrequencyHours();
            case "MSCU":
                return carrierProperties.getMsc().getPolling().getMaxFrequencyHours();
            default:
                return 24;
        }
    }

    // ============================================
    // HELPER METHODS
    // ============================================

    private boolean shouldPoll(TrackingContainer tracking) {
        if (tracking.isDeleted()) return false;
        if (tracking.getSystemState() != SystemState.TRACKING_ACTIVE) return false;
        if (tracking.isCompleted()) return false;
        if (tracking.isExpired()) return false;

        Carrier carrier = tracking.getCarrier();
        if (carrier == null || !carrier.getApiEnabled()) return false;

        return true;
    }

    private void recordPollingHistory(
        TrackingContainer tracking,
        boolean success,
        long responseTimeMs,
        boolean hasChanges,
        String errorMessage
    ) {
        PollingHistory history = new PollingHistory();
        history.setTracking(tracking);
        history.setPollTimestamp(LocalDateTime.now());
        history.setSuccess(success);
        history.setResponseTimeMs((int) responseTimeMs);
        history.setChangesDetected(hasChanges);
        history.setErrorMessage(errorMessage);
        pollingHistoryRepository.save(history);
    }

    @Override
    @Transactional
    public void forcePoll(UUID trackingId) {
        log.info("🔄 Force polling tracking: {}", trackingId);

        TrackingContainer tracking = trackingRepository.findById(trackingId)
            .orElseThrow(() -> new RuntimeException("Tracking not found: " + trackingId));

        tracking.setNextPollAt(LocalDateTime.now().minusMinutes(1));
        trackingRepository.save(tracking);

        pollTracking(trackingId);
    }

    private Integer extractMaxDurationDays(Map<String, Object> config) {
        if (config != null && config.containsKey("maxDurationDays")) {
            return (Integer) config.get("maxDurationDays");
        }
        return 60; // default
    }

    private void createExpirationAlert(TrackingContainer tracking) {
        List<TrackingAlert> existingAlerts = alertRepository
            .findUnresolvedByTrackingId(tracking.getId());

        boolean hasExpirationAlert = existingAlerts.stream()
            .anyMatch(a -> a.getAlertType() == AlertType.EXPIRING_SOON && !a.getResolved());

        if (hasExpirationAlert) {
            return;
        }

        TrackingAlert alert = new TrackingAlert();
        alert.setTracking(tracking);
        alert.setAlertType(AlertType.EXPIRING_SOON);
        alert.setSeverity(AlertSeverity.WARNING);
        alert.setTitle("Tracking Expired");
        alert.setMessage(String.format(
            "Tracking %s has reached its maximum duration and has been automatically completed.",
            tracking.getTrackingNumber()
        ));
        alert.setImpact("Automatic polling has been stopped");
        alert.setResolved(false);

        alertRepository.save(alert);
        notificationDispatcher.notifyAlert(alert);

        log.info("🔔 Created and sent expiration alert for: {}",
            tracking.getTrackingNumber());
    }

    private void createPollingErrorAlert(TrackingContainer tracking, int attempts) {
        List<TrackingAlert> existingAlerts = alertRepository
            .findUnresolvedByTrackingId(tracking.getId());

        boolean hasPollingErrorAlert = existingAlerts.stream()
        		.anyMatch(a -> a.getAlertType() == AlertType.CARRIER_ERROR && !a.getResolved());

        if (hasPollingErrorAlert) {
            return;
        }

        TrackingAlert alert = new TrackingAlert();
        alert.setTracking(tracking);
        alert.setAlertType(AlertType.CARRIER_ERROR);
        alert.setSeverity(attempts >= 5 ? AlertSeverity.CRITICAL : AlertSeverity.WARNING);
        alert.setTitle("Polling Failures Detected");
        alert.setMessage(String.format(
            "Failed to poll tracking data %d times consecutively.",
            attempts
        ));
        alert.setImpact(
            attempts >= 5 ?
                "Tracking has been paused due to repeated failures" :
                "May affect tracking accuracy"
        );
        alert.setResolved(false);

        alertRepository.save(alert);
        notificationDispatcher.notifyAlert(alert);

        log.warn("⚠️ Created polling error alert for tracking: {} (attempts: {})",
            tracking.getTrackingNumber(), attempts);
    }
}
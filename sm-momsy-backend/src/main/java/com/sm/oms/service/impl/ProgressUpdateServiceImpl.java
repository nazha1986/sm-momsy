// ProgressUpdateServiceImpl.java
package com.sm.oms.service.impl;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.sm.oms.domain.entity.TrackingAlert;
import com.sm.oms.domain.entity.TrackingContainer;
import com.sm.oms.domain.entity.TrackingEvent;
import com.sm.oms.domain.entity.enums.AlertSeverity;
import com.sm.oms.domain.entity.enums.AlertType;
import com.sm.oms.domain.entity.enums.LifecycleState;
import com.sm.oms.domain.entity.enums.SystemState;
import com.sm.oms.domain.repository.TrackingAlertRepository;
import com.sm.oms.domain.repository.TrackingContainerRepository;
import com.sm.oms.domain.repository.TrackingEventRepository;
import com.sm.oms.dto.response.TrackingProgressResponse;
import com.sm.oms.service.NotificationDispatcherService;
import com.sm.oms.service.ProgressCalculationService;
import com.sm.oms.service.ProgressUpdateService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class ProgressUpdateServiceImpl implements ProgressUpdateService {
	private final ProgressCalculationService progressCalculationService;
	private final TrackingContainerRepository trackingRepository;
	private final TrackingEventRepository eventRepository;
	private final TrackingAlertRepository alertRepository;
	private final NotificationDispatcherService notificationDispatcher;
	private final ObjectMapper objectMapper;
    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("MMM dd, yyyy HH:mm");

	@Override
	@Transactional
	public Optional<TrackingProgressResponse> calculateAndPersistProgress(TrackingContainer tracking) {
		try {
			log.debug("🔄 Calculating and persisting progress for: {}", tracking.getTrackingNumber());

			// Load events for better calculation
			List<TrackingEvent> events = eventRepository.findByTrackingIdOrderByTimestampDesc(tracking.getId());

			// Calculate progress
			Optional<TrackingProgressResponse> progressOpt = progressCalculationService.calculateProgress(tracking,
					events);

			if (progressOpt.isEmpty()) {
				log.warn("⚠️ Could not calculate progress for: {}", tracking.getTrackingNumber());
				return Optional.empty();
			}

			TrackingProgressResponse progress = progressOpt.get();
			double currentProgress = progress.getOverallProgress();

			log.info("📊 Progress calculated for {}: {}%", tracking.getTrackingNumber(), currentProgress);

			// ✅ Store progress as JSON (Map<String, Object>)
			@SuppressWarnings("unchecked")
			Map<String, Object> progressMap = objectMapper.convertValue(progress, Map.class);
			tracking.setProgress(progressMap);

			// ✅ Keep progress_percentage in sync for backward compatibility
			tracking.setProgressPercentage((int) Math.round(currentProgress));

			// ✅ Check 80% threshold (for coming soon alerts)
			checkAndHandleProgress80Threshold(tracking, currentProgress);

			// ✅ Check 100% completion
			checkAndHandleProgress100Completion(tracking, currentProgress);

			// Save tracking
			trackingRepository.save(tracking);

			log.info("✅ Progress persisted successfully for: {}", tracking.getTrackingNumber());
			return Optional.of(progress);

		} catch (Exception e) {
			log.error("❌ Error calculating/persisting progress for {}: {}", tracking.getTrackingNumber(),
					e.getMessage(), e);
			return Optional.empty();
		}
	}

	@Override
	@Transactional
	public boolean checkAndHandleProgress80Threshold(TrackingContainer tracking, double currentProgress) {
		// Skip if already handled
		if (Boolean.TRUE.equals(tracking.getProgress80Reached())) {
			return false;
		}

		// Check if progress crossed 80%
		if (currentProgress >= 80.0) {
			log.info("🎯 Progress reached 80% for: {}", tracking.getTrackingNumber());
			tracking.setProgress80Reached(true);
            createComingSoonAlert(tracking);
		}

		return false;
	}

	/**
	 * Create "Coming Soon" alert when 80% reached
	 */
	private void createComingSoonAlert(TrackingContainer tracking) {
	    // Check if alert already exists
	    List<TrackingAlert> existingAlerts = alertRepository
	        .findUnresolvedByTrackingId(tracking.getId());
	    
	    boolean hasComingSoonAlert = existingAlerts.stream()
	        .anyMatch(a -> a.getAlertType() == AlertType.ARRIVAL_IMMINENT && !a.getResolved());
	    
	    if (hasComingSoonAlert) {
	        log.debug("Coming soon alert already exists");
	        return;
	    }

	    // ✅ FIX: Build message based on ETA availability
	    String message;
	    if (tracking.getCurrentEta() != null) {
	        message = String.format(
	            "Container %s has reached 80%% progress and is expected to arrive soon.\nEstimated Arrival: %s",
	            tracking.getTrackingNumber(),
	            tracking.getCurrentEta().format(DATE_FORMATTER)
	        );
	    } else {
	        // ✅ No ETA available - generic message
	        message = String.format(
	            "Container %s has reached 80%% progress and is expected to arrive soon. " +
	            "ETA not yet available from carrier.",
	            tracking.getTrackingNumber()
	        );
	        log.warn("⚠️ No ETA available for tracking {} - creating alert without ETA", 
	            tracking.getTrackingNumber());
	    }

	    TrackingAlert alert = new TrackingAlert();
	    alert.setTracking(tracking);
	    alert.setAlertType(AlertType.ARRIVAL_IMMINENT);
	    alert.setSeverity(AlertSeverity.INFO);
	    alert.setTitle("Container Arriving Soon");
	    alert.setMessage(message);
	    alert.setImpact("Prepare for customs clearance and delivery");
	    alert.setResolved(false);
	    
	    alertRepository.save(alert);
	    log.info("🚨 Created COMING SOON alert for: {}", tracking.getTrackingNumber());

	    // Notify via dispatcher
	    notificationDispatcher.notifyAlert(alert);
	}

	@Override
	@Transactional
	public boolean checkAndHandleProgress100Completion(TrackingContainer tracking, double currentProgress) {
		if (currentProgress >= 99.5) {
			log.info("🎉 Progress reached 100% for: {}", tracking.getTrackingNumber());

			// ✅ Update lifecycle state to DELIVERED
			if (tracking.getLifecycleState() != LifecycleState.DELIVERED) {
				tracking.setLifecycleState(LifecycleState.DELIVERED);
				tracking.setCompletedAt(LocalDateTime.now());
				tracking.setCompletionNotes("Auto-completed: Container arrived at destination");
			}

			// ✅ Set system state to TRACKING_COMPLETED
			tracking.setSystemState(SystemState.TRACKING_COMPLETED);

			// ✅ Send completion notification (only once)
			if (!Boolean.TRUE.equals(tracking.getCompletionNotificationSent())) {
				sendCompletionNotification(tracking);
				tracking.setCompletionNotificationSent(true);
				return true;
			}
		}
		return false;
	}

	/**
	 * Send completion notification
	 */
	private void sendCompletionNotification(TrackingContainer tracking) {
		try {
			// Create completion alert
			TrackingAlert completionAlert = new TrackingAlert();
			completionAlert.setTracking(tracking);
			completionAlert.setAlertType(AlertType.ARRIVAL_IMMINENT);
			completionAlert.setSeverity(AlertSeverity.INFO);
			completionAlert.setTitle("🎉 Container Delivered");
			completionAlert.setMessage(String.format("Container %s has been delivered to destination port: %s",
					tracking.getTrackingNumber(),
					tracking.getDestinationPortEntity() != null ? tracking.getDestinationPortEntity().getPortName()
							: "destination"));
			completionAlert.setImpact("Tracking completed successfully");
			completionAlert.setDaysUntilArrival(0);
			completionAlert.setResolved(false);

			alertRepository.save(completionAlert);

			// Send notification through dispatcher
			notificationDispatcher.notifyAlert(completionAlert);

			log.info("✅ Completion notification sent for: {}", tracking.getTrackingNumber());

		} catch (Exception ex) {
			log.error("❌ Failed to send completion notification: {}", ex.getMessage(), ex);
		}
	}
	
    /**
     * Estimate days until arrival based on progress
     * Simple heuristic when ETA is not available
     */
    private int estimateDaysUntilArrival(double progress) {
        if (progress >= 95) return 1;
        if (progress >= 90) return 2;
        if (progress >= 85) return 3;
        if (progress >= 80) return 5;
        return 7;
    }

}
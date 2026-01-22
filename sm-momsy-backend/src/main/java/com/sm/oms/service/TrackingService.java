// src/main/java/com/sm/oms/service/TrackingService.java
package com.sm.oms.service;

import com.sm.oms.domain.entity.enums.LifecycleState;
import com.sm.oms.domain.entity.enums.SystemState;
import com.sm.oms.dto.request.CreateTrackingRequest;
import com.sm.oms.dto.request.UpdateTrackingRequest;
import com.sm.oms.dto.response.*;
import org.springframework.data.domain.Pageable;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public interface TrackingService {

    /**
     * Get all trackings with filters and pagination
     */
    PageResponse<TrackingResponse> getAllTrackings(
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
    );

    /**
     * Get tracking by ID
     */
    TrackingResponse getTrackingById(UUID id);

    /**
     * Get tracking detail with events and alerts
     */
    TrackingDetailResponse getTrackingDetail(UUID id);

    /**
     * Create new tracking
     */
    TrackingResponse createTracking(CreateTrackingRequest request);

    /**
     * Update existing tracking
     */
    TrackingResponse updateTracking(UUID id, UpdateTrackingRequest request);

    /**
     * Delete tracking
     */
    void deleteTracking(UUID id);

    /**
     * Pause tracking
     */
    TrackingResponse pauseTracking(UUID id, String pauseReason);

    /**
     * Resume tracking
     */
    TrackingResponse resumeTracking(UUID id);

    /**
     * Complete tracking
     */
    TrackingResponse completeTracking(UUID id, String completionNotes);

    /**
     * Refresh tracking data from carrier
     */
    TrackingResponse refreshTracking(UUID id);

    /**
     * Get tracking statistics
     */
    TrackingStatsResponse getTrackingStats();

    /**
     * Bulk update trackings
     */
    void bulkUpdateTrackings(List<UUID> trackingIds, UpdateTrackingRequest request);

    /**
     * Bulk delete trackings
     */
    void bulkDeleteTrackings(List<UUID> trackingIds);

    /**
     * Get active alerts
     */
    List<TrackingAlertResponse> getActiveAlerts(Integer limit);

    /**
     * Get arriving soon trackings
     */
    List<TrackingResponse> getArrivingSoon(Integer daysThreshold, Integer limit);

    /**
     * Resolve alert
     */
    void resolveAlert(UUID alertId);

    /**
     * Mark alert as read for current user
     */
    void markAlertAsRead(UUID alertId);
}

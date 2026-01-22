// src/main/java/com/sm/oms/service/TrackingAlertService.java
package com.sm.oms.service;

import com.sm.oms.domain.entity.enums.AlertSeverity;
import com.sm.oms.domain.entity.enums.AlertType;
import com.sm.oms.dto.response.TrackingAlertResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public interface TrackingAlertService {

    /**
     * Get all alerts with filters and pagination
     */
    Page<TrackingAlertResponse> getAllAlerts(
        AlertSeverity severity,
        AlertType alertType,
        Boolean resolved,
        LocalDateTime dateFrom,
        LocalDateTime dateTo,
        Pageable pageable
    );

    /**
     * Get unresolved alerts for current user's locations
     */
    List<TrackingAlertResponse> getUnresolvedAlerts(Integer limit);

    /**
     * Get alerts by tracking ID
     */
    List<TrackingAlertResponse> getAlertsByTrackingId(UUID trackingId);

    /**
     * Resolve alert
     */
    void resolveAlert(UUID alertId);

    /**
     * Mark alert as read for current user
     */
    void markAlertAsRead(UUID alertId);

    /**
     * Bulk resolve alerts
     */
    void bulkResolveAlerts(List<UUID> alertIds);
}
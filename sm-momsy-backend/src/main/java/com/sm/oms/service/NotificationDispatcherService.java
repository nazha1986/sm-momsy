// src/main/java/com/sm/oms/service/NotificationDispatcherService.java
package com.sm.oms.service;

import com.sm.oms.domain.entity.TrackingAlert;
import com.sm.oms.domain.entity.TrackingContainer;
import com.sm.oms.service.model.NotificationRequest;

/**
 * Centralized notification dispatcher service
 * Handles routing notifications to appropriate channels (EMAIL, SMS, WHATSAPP, IN_APP)
 */
public interface NotificationDispatcherService {
    
    /**
     * Send notification based on request configuration
     * Respects global settings and tracking-specific configuration
     * 
     * @param request Notification request with all details
     */
    void dispatch(NotificationRequest request);
    
    /**
     * Send alert notification
     * Extracts configuration from tracking and sends to configured channels
     * 
     * @param alert Alert to notify about
     */
    void notifyAlert(TrackingAlert alert);
    
    /**
     * Send "arriving soon" notification
     * 
     * @param tracking Tracking container arriving soon
     * @param daysUntilArrival Days until arrival
     */
    void notifyArrivingSoon(TrackingContainer tracking, int daysUntilArrival);
    
    /**
     * Send status change notification
     * 
     * @param tracking Tracking container with status change
     * @param oldStatus Old lifecycle state
     * @param newStatus New lifecycle state
     */
    void notifyStatusChange(TrackingContainer tracking, String oldStatus, String newStatus, int newEventsCount);
    
    /**
     * Check if notifications should be sent for this tracking
     * Validates global settings, tracking config, and notification window
     * 
     * @param tracking Tracking container
     * @return true if notifications should be sent
     */
    boolean shouldNotify(TrackingContainer tracking);
}
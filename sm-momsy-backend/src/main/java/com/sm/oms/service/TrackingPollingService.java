// TrackingPollingService.java
package com.sm.oms.service;

import com.sm.oms.domain.entity.TrackingContainer;

import java.util.UUID;

public interface TrackingPollingService {
    
    /**
     * Poll a single tracking and update database
     * 
     * @param trackingId Tracking ID
     */
    void pollTracking(UUID trackingId);
    
    /**
     * Poll all trackings that are due for polling
     * This is called by the scheduler
     */
    void pollDueTrackings();
    
    /**
     * Calculate next poll time based on tracking config and carrier settings
     */
    java.time.LocalDateTime calculateNextPollTime(TrackingContainer tracking);
    
    /**
     * Force immediate poll (used by manual refresh)
     */
    void forcePoll(UUID trackingId);
}
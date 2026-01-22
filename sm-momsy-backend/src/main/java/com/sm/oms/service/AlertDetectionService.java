// AlertDetectionService.java
package com.sm.oms.service;

import com.sm.oms.domain.entity.TrackingContainer;
import com.sm.oms.integration.model.StandardizedTrackingData;
import com.sm.oms.service.model.DetectedAlert;

import java.util.List;

public interface AlertDetectionService {
    
    /**
     * Analyze tracking data and detect alerts
     * 
     * @param tracking Current tracking entity
     * @param newData Newly fetched data from carrier
     * @return List of detected alerts (to be saved)
     */
    List<DetectedAlert> detectAlerts(TrackingContainer tracking, StandardizedTrackingData newData);
    
    /**
     * Check if tracking is expiring soon
     */
    boolean isExpiringSoon(TrackingContainer tracking);
    
    /**
     * Check if there's a significant delay
     */
    boolean hasSignificantDelay(TrackingContainer tracking, StandardizedTrackingData newData);
    
    /**
     * Check if ETA changed significantly
     */
    boolean hasEtaChanged(TrackingContainer tracking, StandardizedTrackingData newData);
    
    /**
     * Check if no updates received for too long
     */
    boolean hasNoRecentUpdates(TrackingContainer tracking);
}
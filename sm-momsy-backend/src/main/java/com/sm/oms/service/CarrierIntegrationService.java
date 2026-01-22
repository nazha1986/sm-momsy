// CarrierIntegrationService.java
package com.sm.oms.service;

import com.sm.oms.integration.model.StandardizedTrackingData;

import java.util.UUID;

public interface CarrierIntegrationService {
    
    /**
     * Fetch tracking data from carrier API
     * 
     * @param trackingNumber Container/B/L number
     * @param carrierId Carrier ID
     * @return Standardized tracking data
     */
    StandardizedTrackingData fetchTrackingData(String trackingNumber, UUID carrierId);
    
    /**
     * Refresh tracking by loading from DB and fetching new data
     * 
     * @param trackingId Tracking ID
     * @return Standardized tracking data
     */
    StandardizedTrackingData refreshTracking(UUID trackingId);
    
    /**
     * Test carrier API connection
     * 
     * @param carrierId Carrier ID
     * @return true if connection successful
     */
    boolean testCarrierConnection(UUID carrierId);
}
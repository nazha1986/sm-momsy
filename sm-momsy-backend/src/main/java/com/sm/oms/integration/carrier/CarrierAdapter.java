// CarrierAdapter.java
package com.sm.oms.integration.carrier;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;

import com.sm.oms.domain.entity.enums.TrackingNumberType;
import com.sm.oms.integration.model.StandardizedTrackingData;

/**
 * Interface for carrier-specific adapters Each carrier (Maersk, MSC, CMA CGM,
 * etc.) implements this interface
 */
public interface CarrierAdapter {
	Logger JSON_LOGGER = LoggerFactory.getLogger(CarrierAdapter.class);

	/**
	 * Get the carrier code (e.g., "MAEU", "MSCU")
	 */
	String getCarrierCode();

	/**
	 * Fetch tracking data from carrier API
	 * 
	 * @param trackingNumber Container/B/L number
	 * @return Standardized tracking data
	 */
	StandardizedTrackingData fetchTracking(String trackingNumber);

	/**
	 * Normalize raw carrier response to standardized format
	 * 
	 * @param trackingNumber Container number
	 * @param rawResponse    Raw API response
	 * @return Standardized tracking data
	 */
	StandardizedTrackingData normalizeData(String trackingNumber, Object rawResponse);


	/**
	 * Get recommended polling frequency in hours for this carrier
	 * 
	 * @return hours between polls
	 */
	default int getRecommendedPollingFrequencyHours() {
		return 6; // Default 6 hours
	}

	/**
	 * Helper method to log the raw API response object as a pretty-printed JSON
	 * string. Use this in your concrete implementation right after calling the
	 * carrier API.
	 *
	 * @param trackingNumber Container/B/L number
	 * @param rawResponse    Raw API response object (e.g., the one passed to
	 *                       normalizeData)
	 */
	default void logRawResponseAsJson(String trackingNumber, Object rawResponse) {
		ObjectMapper mapper = new ObjectMapper();
		String jsonResponse;

		try {
			jsonResponse = mapper.writerWithDefaultPrettyPrinter().writeValueAsString(rawResponse);
			JSON_LOGGER.info("Raw response for {} (Code: {}):\n{}", trackingNumber, getCarrierCode(), jsonResponse);
		} catch (JsonProcessingException e) {
			JSON_LOGGER.error("Failed to serialize raw response for {} to JSON:", trackingNumber, e);
		}
	}
	
	
    /**
     * Detect the type of tracking number
     * 
     * @param trackingNumber The identifier to analyze
     * @return Detected type or UNKNOWN
     */
    default TrackingNumberType detectTrackingNumberType(String trackingNumber) {
        if (trackingNumber == null || trackingNumber.trim().isEmpty()) {
            return TrackingNumberType.UNKNOWN;
        }
        
        String normalized = trackingNumber.trim().toUpperCase();
        
        // Standard ISO Container Number: 4 Letters + 7 Digits
        if (normalized.matches("^[A-Z]{4}[0-9]{7}$")) {
            return TrackingNumberType.EQUIPMENT_REFERENCE;
        }
        
        // If longer, likely booking or B/L
        if (normalized.matches("^[A-Z]{4}[A-Z0-9]{8,12}$")) {
            return TrackingNumberType.CARRIER_BOOKING_REFERENCE;
        }
        
        return TrackingNumberType.UNKNOWN;
    }
    
    /**
     * Validate tracking number based on detected type
     */
    default boolean isValidTrackingNumber(String trackingNumber) {
        TrackingNumberType type = detectTrackingNumberType(trackingNumber);
        return type != TrackingNumberType.UNKNOWN;
    }
    
    /**
     * Fetch tracking data with explicit type
     */
    default StandardizedTrackingData fetchTrackingWithType(
        String trackingNumber, 
        TrackingNumberType type
    ) {
        // Default implementation delegates to fetchTracking
        return fetchTracking(trackingNumber);
    }
}
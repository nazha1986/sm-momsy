// GeocodingService.java
package com.sm.oms.service;

import com.sm.oms.domain.entity.Port;
import java.util.Optional;

/**
 * Service for geocoding and port management
 * Handles port lookup and creation via Nominatim API
 */
public interface GeocodingService {
    
    /**
     * Find or create port by number or name
     * 1. Try to find by portNumber if provided
     * 2. Try to find by portName (fuzzy search)
     * 3. Call Nominatim API if not found
     * 4. Create new Port record
     * 
     * @param portNumber Port number (can be null)
     * @param portName Port name (required)
     * @return Port entity (existing or newly created)
     */
    Port findOrCreatePort(String portNumber, String portName);
    
    /**
     * Geocode a location name using Nominatim API
     * Respects rate limits (1 request/second)
     * 
     * @param locationName Location name to geocode
     * @return Optional Port with geocoded data
     */
    Optional<Port> geocodeLocation(String locationName);
    
    /**
     * Find existing port by name (fuzzy search)
     * 
     * @param portName Port name to search
     * @return Optional existing Port
     */
    Optional<Port> findByName(String portName);
}
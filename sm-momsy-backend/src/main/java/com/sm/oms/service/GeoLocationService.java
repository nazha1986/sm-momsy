// src/main/java/com/sm/oms/service/GeoLocationService.java
package com.sm.oms.service;

import com.sm.oms.domain.entity.GeoLocation;
import java.util.Optional;

/**
 * Service for managing geographic locations (not limited to ports)
 */
public interface GeoLocationService {
    
    /**
     * Find or create geographic location by code or name
     * 1. Try to find by location code
     * 2. Try to find by location name (fuzzy search)
     * 3. Call Nominatim API if not found
     * 4. Create new GeoLocation record
     * 
     * @param locationCode Location code (can be null)
     * @param locationName Location name (required)
     * @return GeoLocation entity (existing or newly created)
     */
    GeoLocation findOrCreateLocation(String locationCode, String locationName);
    
    /**
     * Geocode a location name using Nominatim API
     * 
     * @param locationName Location name to geocode
     * @return Optional GeoLocation with geocoded data
     */
    Optional<GeoLocation> geocodeLocation(String locationName);
    
    /**
     * Find existing location by name (fuzzy search)
     * 
     * @param locationName Location name to search
     * @return Optional existing GeoLocation
     */
    Optional<GeoLocation> findByName(String locationName);
}
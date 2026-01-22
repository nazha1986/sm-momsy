// src/main/java/com/sm/oms/service/impl/GeoLocationServiceImpl.java
package com.sm.oms.service.impl;

import java.math.BigDecimal;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicLong;

import org.springframework.cache.annotation.CacheEvict;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClient;

import com.fasterxml.jackson.databind.ObjectMapper;

import com.sm.oms.domain.entity.GeoLocation;
import com.sm.oms.domain.repository.GeoLocationRepository;
import com.sm.oms.dto.response.NominatimResponse;
import com.sm.oms.service.GeoLocationService;
import com.sm.oms.util.PortNameUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class GeoLocationServiceImpl implements GeoLocationService {
    
    private final GeoLocationRepository geoLocationRepository;
    private final RestClient.Builder restClientBuilder;
    
    // Rate limiting: max 1 request per second
    private final AtomicLong lastRequestTime = new AtomicLong(0);
    private static final long MIN_REQUEST_INTERVAL_MS = 1000;
    private static final String NOMINATIM_URL = "https://nominatim.openstreetmap.org";
    private static final String USER_AGENT = "SM-Momsy-OMS/1.0 (shipping-location-lookup)";
    
    @Override
    @Transactional
    @CacheEvict(value = "geo_locations", allEntries = true)
    public GeoLocation findOrCreateLocation(String locationCode, String locationName) {
        log.debug("🔍 Finding or creating location: code={}, name={}", locationCode, locationName);
        
        // ✅ Validate location name
        if (!PortNameUtils.isValid(locationName)) {
            throw new IllegalArgumentException("Invalid location name: " + locationName);
        }
        
        // ✅ Capitalize location name
        String capitalizedName = PortNameUtils.capitalize(locationName);
        log.debug("Capitalized location name: '{}' → '{}'", locationName, capitalizedName);
        
        // 1️⃣ Try to find by location code
        if (locationCode != null && !locationCode.trim().isEmpty()) {
            String normalizedCode = locationCode.trim().toUpperCase();
            Optional<GeoLocation> existingByCode = geoLocationRepository.findByLocationCode(normalizedCode);
            if (existingByCode.isPresent()) {
                GeoLocation existing = existingByCode.get();
                log.debug("✅ Found location by code: {} ({})", existing.getLocationName(), normalizedCode);
                
                // Update name if different
                if (!PortNameUtils.equals(existing.getLocationName(), capitalizedName)) {
                    log.info("Updating location name: '{}' → '{}'", existing.getLocationName(), capitalizedName);
                    existing.setLocationName(capitalizedName);
                    return geoLocationRepository.save(existing);
                }
                return existing;
            }
        }
        
        // 2️⃣ Try to find by name (fuzzy search)
        Optional<GeoLocation> existingByName = findByNameWithSimilarity(capitalizedName);
        if (existingByName.isPresent()) {
            GeoLocation existing = existingByName.get();
            log.debug("✅ Found location by name similarity: {} ({})", 
                existing.getLocationName(), existing.getLocationCode());
            
            // Update code if provided and missing
            if (locationCode != null && !locationCode.trim().isEmpty() 
                && (existing.getLocationCode() == null || existing.getLocationCode().isEmpty())) {
                String normalizedCode = locationCode.trim().toUpperCase();
                log.info("Updating location code for {}: '{}' → '{}'", 
                    existing.getLocationName(), existing.getLocationCode(), normalizedCode);
                existing.setLocationCode(normalizedCode);
                return geoLocationRepository.save(existing);
            }
            return existing;
        }
        
        // 3️⃣ Call Nominatim API
        log.info("🌍 Location not found in DB, calling Nominatim API for: {}", capitalizedName);
        Optional<GeoLocation> geocodedLocation = geocodeLocation(capitalizedName);
        
        if (geocodedLocation.isEmpty()) {
            log.warn("⚠️ Nominatim API returned no results for: {}", capitalizedName);
            return null;
        }
        
        // 4️⃣ Save geocoded location
        GeoLocation location = geocodedLocation.get();
        location.setLocationName(capitalizedName);
        
        if (locationCode != null && !locationCode.trim().isEmpty()) {
            location.setLocationCode(locationCode.trim().toUpperCase());
        }
        
        GeoLocation savedLocation = geoLocationRepository.save(location);
        log.info("✅ Created new location: {} ({})", 
            savedLocation.getLocationName(), savedLocation.getLocationCode());
        
        return savedLocation;
    }
    
    @Override
    public Optional<GeoLocation> geocodeLocation(String locationName) {
        String capitalizedName = PortNameUtils.capitalize(locationName);
        
        enforceRateLimit();
        
        try {
            RestClient client = restClientBuilder
                .baseUrl(NOMINATIM_URL)
                .defaultHeader("User-Agent", USER_AGENT)
                .defaultHeader("Accept-Language", "en-US,en;q=0.9")
                .build();
            
            String response = client.get()
                .uri(uriBuilder -> uriBuilder
                    .path("/search")
                    .queryParam("q", capitalizedName)
                    .queryParam("addressdetails", "1")
                    .queryParam("format", "jsonv2")
                    .queryParam("limit", "3")
                    .build())
                .retrieve()
                .body(String.class);
            
            if (response == null || response.trim().isEmpty() || response.equals("[]")) {
                log.warn("⚠️ Nominatim returned empty response for: {}", capitalizedName);
                return Optional.empty();
            }
            
            ObjectMapper mapper = new ObjectMapper();
            NominatimResponse[] results = mapper.readValue(response, NominatimResponse[].class);
            
            if (results.length == 0) {
                return Optional.empty();
            }
            
            NominatimResponse bestMatch = findBestMatch(results, capitalizedName);
            log.debug("🎯 Nominatim best match: {} (lat={}, lon={})", 
                bestMatch.getDisplayName(), bestMatch.getLat(), bestMatch.getLon());
            
            return Optional.of(mapToGeoLocation(bestMatch, capitalizedName));
            
        } catch (Exception e) {
            log.error("❌ Error calling Nominatim API for: {}", capitalizedName, e);
            return Optional.empty();
        }
    }
    
    @Override
    @Transactional(readOnly = true)
    public Optional<GeoLocation> findByName(String locationName) {
        String capitalizedName = PortNameUtils.capitalize(locationName);
        
        // 1. Exact match
        List<GeoLocation> allLocations = geoLocationRepository.findAll();
        Optional<GeoLocation> exactMatch = allLocations.stream()
            .filter(l -> PortNameUtils.equals(l.getLocationName(), capitalizedName))
            .findFirst();
        
        if (exactMatch.isPresent()) {
            log.debug("Found exact match for: {}", capitalizedName);
            return exactMatch;
        }
        
        // 2. Fuzzy match
        return findByNameWithSimilarity(capitalizedName);
    }
    
    // ==================== PRIVATE HELPER METHODS ====================
    
    private Optional<GeoLocation> findByNameWithSimilarity(String locationName) {
        List<GeoLocation> allLocations = geoLocationRepository.findAll();
        
        return allLocations.stream()
            .map(location -> new LocationMatch(location, 
                PortNameUtils.similarity(location.getLocationName(), locationName)))
            .filter(match -> match.similarity > 0.80)
            .max(Comparator.comparingDouble(match -> match.similarity))
            .map(match -> {
                log.debug("Found fuzzy match: {} (similarity: {:.2f})", 
                    match.location.getLocationName(), match.similarity);
                return match.location;
            });
    }
    
    private static class LocationMatch {
        final GeoLocation location;
        final double similarity;
        
        LocationMatch(GeoLocation location, double similarity) {
            this.location = location;
            this.similarity = similarity;
        }
    }
    
    private NominatimResponse findBestMatch(NominatimResponse[] results, String searchName) {
        if (results.length == 1) {
            return results[0];
        }
        
        NominatimResponse bestMatch = results[0];
        double bestScore = 0.0;
        
        for (NominatimResponse result : results) {
            String resultName = result.getName() != null ? result.getName() : result.getDisplayName();
            double score = PortNameUtils.similarity(resultName, searchName);
            
            if (score > bestScore) {
                bestScore = score;
                bestMatch = result;
            }
        }
        
        log.debug("Best Nominatim match: {} (score: {:.2f})", 
            bestMatch.getDisplayName(), bestScore);
        return bestMatch;
    }
    
    private void enforceRateLimit() {
        long now = Instant.now().toEpochMilli();
        long lastRequest = lastRequestTime.get();
        long timeSinceLastRequest = now - lastRequest;
        
        if (timeSinceLastRequest < MIN_REQUEST_INTERVAL_MS) {
            long sleepTime = MIN_REQUEST_INTERVAL_MS - timeSinceLastRequest;
            try {
                log.debug("⏳ Rate limiting: sleeping {}ms", sleepTime);
                Thread.sleep(sleepTime);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
                log.warn("⚠️ Rate limit sleep interrupted");
            }
        }
        
        lastRequestTime.set(Instant.now().toEpochMilli());
    }
    
    private GeoLocation mapToGeoLocation(NominatimResponse response, String originalName) {
        GeoLocation location = new GeoLocation();
        
        // Use original capitalized name
        location.setLocationName(originalName);
        
        // Set source
        location.setSource("NOMINATIM");
        
        // Country info
        if (response.getAddress() != null) {
            String countryCode = response.getAddress().getCountryCode();
            if (countryCode != null) {
                location.setCountryCode(countryCode.toUpperCase());
            }
            
            String country = response.getAddress().getCountry();
            if (country != null) {
                location.setCountryName(PortNameUtils.capitalize(country));
            }
            
            String region = response.getAddress().getState() != null 
                ? response.getAddress().getState() 
                : response.getAddress().getMunicipality();
            if (region != null) {
                location.setRegionName(PortNameUtils.capitalize(region));
            }
        }
        
        // Coordinates
        try {
            location.setLatitude(new BigDecimal(response.getLat()));
            location.setLongitude(new BigDecimal(response.getLon()));
        } catch (NumberFormatException e) {
            log.warn("⚠️ Invalid coordinates: lat={}, lon={}", 
                response.getLat(), response.getLon());
        }
        
        return location;
    }
}
// GeocodingServiceImpl.java - FIXED VERSION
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

import com.sm.oms.domain.entity.Port;
import com.sm.oms.domain.repository.PortRepository;
import com.sm.oms.dto.response.NominatimResponse;
import com.sm.oms.service.GeocodingService;
import com.sm.oms.util.Constants;
import com.sm.oms.util.PortNameUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class GeocodingServiceImpl implements GeocodingService {

    private final PortRepository portRepository;
    private final RestClient.Builder restClientBuilder;
    
    // Rate limiting: max 1 request per second
    private final AtomicLong lastRequestTime = new AtomicLong(0);
    private static final long MIN_REQUEST_INTERVAL_MS = 1000;
    
    private static final String NOMINATIM_URL = "https://nominatim.openstreetmap.org";
    private static final String USER_AGENT = "SM-Momsy-OMS/1.0 (shipping-port-lookup)";

    @Override
    @Transactional
    @CacheEvict(value = Constants.CACHE_PORTS, allEntries = true)
    public Port findOrCreatePort(String portNumber, String portName) {
        log.debug("🔍 Finding or creating port: number={}, name={}", portNumber, portName);
        
        // ✅ Validate port name
        if (!PortNameUtils.isValid(portName)) {
            throw new IllegalArgumentException("Invalid port name: " + portName);
        }
        
        // ✅ Capitalize port name immediately
        String capitalizedName = PortNameUtils.capitalize(portName);
        log.debug("Capitalized port name: '{}' → '{}'", portName, capitalizedName);
        
        // 1️⃣ Try to find by portNumber if provided
        if (portNumber != null && !portNumber.trim().isEmpty()) {
            String normalizedNumber = portNumber.trim().toUpperCase();
            Optional<Port> existingByNumber = portRepository.findByPortNumber(normalizedNumber);
            if (existingByNumber.isPresent()) {
                Port existing = existingByNumber.get();
                log.debug("✅ Found port by number: {} ({})", existing.getPortName(), normalizedNumber);
                
                // ✅ Update name if it was missing or different
                if (existing.getPortName() == null || 
                    !PortNameUtils.equals(existing.getPortName(), capitalizedName)) {
                    log.info("Updating port name: '{}' → '{}'", existing.getPortName(), capitalizedName);
                    existing.setPortName(capitalizedName);
                    return portRepository.save(existing);
                }
                
                return existing;
            }
        }
        
        // 2️⃣ Try to find by name (fuzzy search with similarity scoring)
        Optional<Port> existingByName = findByNameWithSimilarity(capitalizedName);
        if (existingByName.isPresent()) {
            Port existing = existingByName.get();
            log.debug("✅ Found port by name similarity: {} (match: {})", 
                existing.getPortName(), existing.getPortNumber());
            
            // ✅ Update port number if it was provided and missing
            if (portNumber != null && !portNumber.trim().isEmpty() && 
                (existing.getPortNumber() == null || existing.getPortNumber().startsWith("NOM-") || existing.getPortNumber().startsWith("UNKN-"))) {
                String normalizedNumber = portNumber.trim().toUpperCase();
                log.info("Updating port number for {}: '{}' → '{}'", 
                    existing.getPortName(), existing.getPortNumber(), normalizedNumber);
                existing.setPortNumber(normalizedNumber);
                return portRepository.save(existing);
            }
            
            return existing;
        }
        
        // 3️⃣ Call Nominatim API for geocoding
        log.info("🌐 Port not found in DB, calling Nominatim API for: {}", capitalizedName);
        Optional<Port> geocodedPort = geocodeLocation(capitalizedName);
        
        if (geocodedPort.isEmpty()) {
            log.warn("⚠️ Nominatim API returned no results for: {}", capitalizedName);
            // Create minimal port with capitalized name
            return createMinimalPort(portNumber, capitalizedName);
        }
        
        // 4️⃣ Save geocoded port with capitalized name
        Port port = geocodedPort.get();
        
        // ✅ Set capitalized name
        port.setPortName(capitalizedName);
        
        // ✅ Set port number (use provided or generated)
        if (portNumber != null && !portNumber.trim().isEmpty()) {
            port.setPortNumber(portNumber.trim().toUpperCase());
        }
        
        Port savedPort = portRepository.save(port);
        log.info("✅ Created new port: {} ({})", savedPort.getPortName(), savedPort.getPortNumber());
        
        return savedPort;
    }

    @Override
    public Optional<Port> geocodeLocation(String locationName) {
        // ✅ Use capitalized name for API call
        String capitalizedName = PortNameUtils.capitalize(locationName);
        
        // Rate limiting check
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
                    .queryParam("limit", "3") // ✅ Get top 3 results for better matching
                    .build())
                .retrieve()
                .body(String.class);
            
            if (response == null || response.trim().isEmpty() || response.equals("[]")) {
                log.warn("⚠️ Nominatim returned empty response for: {}", capitalizedName);
                return Optional.empty();
            }
            
            // Parse JSON response
            ObjectMapper mapper = new ObjectMapper();
            NominatimResponse[] results = mapper.readValue(response, NominatimResponse[].class);
            
            if (results.length == 0) {
                return Optional.empty();
            }
            
            // ✅ Find best match based on name similarity
            NominatimResponse bestMatch = findBestMatch(results, capitalizedName);
            
            log.debug("📍 Nominatim best match: {} (lat={}, lon={})", 
                bestMatch.getDisplayName(), bestMatch.getLat(), bestMatch.getLon());
            
            return Optional.of(mapToPort(bestMatch, capitalizedName));
            
        } catch (Exception e) {
            log.error("❌ Error calling Nominatim API for: {}", capitalizedName, e);
            return Optional.empty();
        }
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Port> findByName(String portName) {
        // ✅ Capitalize for consistent search
        String capitalizedName = PortNameUtils.capitalize(portName);
        String normalizedName = PortNameUtils.normalize(capitalizedName);
        
        // 1. Exact match (case-insensitive)
        List<Port> allPorts = portRepository.findAll();
        Optional<Port> exactMatch = allPorts.stream()
            .filter(p -> PortNameUtils.equals(p.getPortName(), capitalizedName))
            .findFirst();
        
        if (exactMatch.isPresent()) {
            log.debug("Found exact match for: {}", capitalizedName);
            return exactMatch;
        }
        
        // 2. Fuzzy match
        return findByNameWithSimilarity(capitalizedName);
    }

    // ==================== PRIVATE HELPER METHODS ====================
    
    /**
     * ✅ NEW: Find port by name with similarity scoring
     * Returns best match if similarity > 0.8
     */
    private Optional<Port> findByNameWithSimilarity(String portName) {
        List<Port> allPorts = portRepository.findAll();
        
        // Calculate similarity for all ports
        return allPorts.stream()
            .map(port -> new PortMatch(port, PortNameUtils.similarity(port.getPortName(), portName)))
            .filter(match -> match.similarity > 0.80) // ✅ 80% similarity threshold
            .max(Comparator.comparingDouble(match -> match.similarity))
            .map(match -> {
                log.debug("Found fuzzy match: {} (similarity: {:.2f})", 
                    match.port.getPortName(), match.similarity);
                return match.port;
            });
    }
    
    /**
     * ✅ NEW: Helper class for port matching with similarity score
     */
    private static class PortMatch {
        final Port port;
        final double similarity;
        
        PortMatch(Port port, double similarity) {
            this.port = port;
            this.similarity = similarity;
        }
    }
    
    /**
     * ✅ NEW: Find best Nominatim result based on name similarity
     */
    private NominatimResponse findBestMatch(NominatimResponse[] results, String searchName) {
        if (results.length == 1) {
            return results[0];
        }
        
        // Score each result based on name similarity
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
    
    private Port mapToPort(NominatimResponse response, String originalName) {
        Port port = new Port();
        
        // Generate port number from place_id
        port.setPortNumber(response.getPlaceId().toString());
        
        // ✅ Use capitalized original name
        port.setPortName(originalName);
        
        // Country info (capitalize)
        if (response.getAddress() != null) {
            String countryCode = response.getAddress().getCountryCode();
            if (countryCode != null) {
                port.setCountryCode(countryCode.toUpperCase());
            }
            
            String country = response.getAddress().getCountry();
            if (country != null) {
                port.setCountryName(PortNameUtils.capitalize(country));
            }
            
            // Region info (capitalize)
            String region = response.getAddress().getState() != null ? 
                response.getAddress().getState() : 
                response.getAddress().getMunicipality();
            
            if (region != null) {
                port.setRegionName(PortNameUtils.capitalize(region));
            }
        }
        
        // Coordinates
        try {
            port.setLatitude(new BigDecimal(response.getLat()));
            port.setLongitude(new BigDecimal(response.getLon()));
        } catch (NumberFormatException e) {
            log.warn("⚠️ Invalid coordinates: lat={}, lon={}", response.getLat(), response.getLon());
        }
        
        return port;
    }
    
    private Port createMinimalPort(String portNumber, String portName) {
        Port port = new Port();
        
        // ✅ Use provided number (uppercase) or generate one
        if (portNumber != null && !portNumber.trim().isEmpty()) {
            port.setPortNumber(portNumber.trim().toUpperCase());
        } else {
            port.setPortNumber("UNKN-" + System.currentTimeMillis());
        }
        
        // ✅ Use capitalized name
        port.setPortName(portName);
        port.setCountryName("Unknown");
        
        Port saved = portRepository.save(port);
        log.info("✅ Created minimal port (no geocoding): {} ({})", 
            saved.getPortName(), saved.getPortNumber());
        
        return saved;
    }
}
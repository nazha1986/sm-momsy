// src/main/java/com/sm/oms/service/helper/TrackingLocationHelper.java
package com.sm.oms.service.helper;

import com.sm.oms.domain.entity.GeoLocation;
import com.sm.oms.domain.entity.Port;
import com.sm.oms.domain.entity.TrackingContainer;
import com.sm.oms.domain.repository.GeoLocationRepository;
import com.sm.oms.dto.request.PortRequest;
import com.sm.oms.service.GeoLocationService;
import com.sm.oms.service.GeocodingService;
import com.sm.oms.util.PortNameUtils;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.util.Optional;

@Slf4j
@Component
@RequiredArgsConstructor
public class TrackingLocationHelper {

    private final GeocodingService geocodingService;
    private final GeoLocationService geoLocationService;
    private final GeoLocationRepository geoLocationRepository;

    /**
     * ✅ Resolve port from PortRequest
     */
    public Port resolvePort(PortRequest portRequest, String portType) {
        try {
            String portNumber = portRequest.getPortNumber();
            String portName = portRequest.getPortName();

            if ((portNumber == null || portNumber.trim().isEmpty()) &&
                (portName == null || portName.trim().isEmpty())) {
                return null;
            }

            if (portNumber != null && !portNumber.trim().isEmpty()) {
                String normalizedNumber = portNumber.trim().toUpperCase();
                String capitalizedName = portName != null && !portName.trim().isEmpty()
                    ? PortNameUtils.capitalize(portName)
                    : null;

                Port port = geocodingService.findOrCreatePort(normalizedNumber, capitalizedName);
                log.info("✅ Resolved {} port: {} ({})", portType, port.getPortName(), port.getPortNumber());
                return port;
            }

            if (portName != null && !portName.trim().isEmpty()) {
                String capitalizedName = PortNameUtils.capitalize(portName);
                if (!PortNameUtils.isValid(capitalizedName)) {
                    log.error("❌ Invalid port name format: '{}'", capitalizedName);
                    return null;
                }

                Port port = geocodingService.findOrCreatePort(null, capitalizedName);
                log.info("✅ Resolved {} port by name: {}", portType, port.getPortName());
                return port;
            }

            return null;

        } catch (Exception e) {
            log.error("❌ Error resolving {} port", portType, e);
            return null;
        }
    }

    /**
     * ✅ Update current location from carrier data
     */
    public boolean updateCurrentLocation(
        TrackingContainer tracking,
        String locationCode,
        String locationName
    ) {
        try {
            LocationData locationData = normalizeLocationData(locationCode, locationName);
            if (locationData == null) {
                log.debug("⚠️ No valid location data provided");
                return false;
            }

            GeoLocation currentLocation = null;

            // 1️⃣ Try to find by location code
            if (locationData.code != null) {
                Optional<GeoLocation> locationByCode = geoLocationRepository
                    .findByLocationCode(locationData.code);
                if (locationByCode.isPresent()) {
                    currentLocation = locationByCode.get();
                    log.debug("✅ Found current location by code: {} ({})",
                        currentLocation.getLocationName(), locationData.code);
                }
            }

            // 2️⃣ Try to find/create by location name
            if (currentLocation == null && locationData.name != null) {
                log.info("🌍 Current location not found by code, trying to resolve: '{}'",
                    locationData.name);

                currentLocation = geoLocationService.findOrCreateLocation(
                    locationData.code,
                    locationData.name
                );

                if (currentLocation != null) {
                    log.info("✅ Resolved current location: {} ({})",
                        currentLocation.getLocationName(),
                        currentLocation.getLocationCode());
                }
            }

            // 3️⃣ Update tracking if location was resolved
            if (currentLocation != null) {
                GeoLocation previousLocation = tracking.getCurrentLocationEntity();

                boolean hasChanged = previousLocation == null ||
                    !currentLocation.getId().equals(previousLocation.getId());

                if (hasChanged) {
                    tracking.setCurrentLocationEntity(currentLocation);
                    log.info("🚢 Updated current location for {}: {} → {}",
                        tracking.getTrackingNumber(),
                        previousLocation != null ? previousLocation.getLocationName() : "none",
                        currentLocation.getLocationName());
                    return true;
                } else {
                    log.debug("Current location unchanged: {}",
                        currentLocation.getLocationName());
                }
            } else {
                log.debug("⚠️ Could not resolve current location from normalized location data");
            }

            return false;

        } catch (Exception e) {
            log.error("❌ Error updating current location for {}: {}",
                tracking.getTrackingNumber(), e.getMessage(), e);
            return false;
        }
    }

    /**
     * ✅ Check if current location matches port by coordinates
     */
    public boolean isAtPortByCoordinates(GeoLocation currentLocationEntity, Port port) {
        if (currentLocationEntity == null || port == null) {
            return false;
        }

        if (currentLocationEntity.getLatitude() == null ||
            currentLocationEntity.getLongitude() == null ||
            port.getLatitude() == null ||
            port.getLongitude() == null) {
            return false;
        }

        double distance = calculateDistance(
            currentLocationEntity.getLatitude(),
            currentLocationEntity.getLongitude(),
            port.getLatitude(),
            port.getLongitude()
        );

        // Consider "at port" if within 20 nautical miles
        return distance <= 20.0;
    }

    /**
     * ✅ Calculate distance using Haversine formula
     */
    private double calculateDistance(
        BigDecimal lat1, BigDecimal lon1,
        BigDecimal lat2, BigDecimal lon2
    ) {
        double earthRadiusNm = 3440.065; // Earth radius in nautical miles

        double lat1Rad = Math.toRadians(lat1.doubleValue());
        double lat2Rad = Math.toRadians(lat2.doubleValue());
        double deltaLat = Math.toRadians(lat2.doubleValue() - lat1.doubleValue());
        double deltaLon = Math.toRadians(lon2.doubleValue() - lon1.doubleValue());

        double a = Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
                   Math.cos(lat1Rad) * Math.cos(lat2Rad) *
                   Math.sin(deltaLon / 2) * Math.sin(deltaLon / 2);

        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

        return earthRadiusNm * c;
    }

    /**
     * ✅ Normalize location data from carrier
     */
    private LocationData normalizeLocationData(String locationCode, String locationName) {
        if ((locationCode == null || locationCode.trim().isEmpty()) &&
            (locationName == null || locationName.trim().isEmpty())) {
            return null;
        }

        String normalizedCode = locationCode != null && !locationCode.trim().isEmpty()
            ? locationCode.trim().toUpperCase()
            : null;

        String normalizedName = locationName != null && !locationName.trim().isEmpty()
            ? PortNameUtils.capitalize(locationName.trim())
            : null;

        if (normalizedName != null && !PortNameUtils.isValid(normalizedName)) {
            log.warn("⚠️ Invalid location name format: '{}'", locationName);
            return null;
        }

        return new LocationData(normalizedCode, normalizedName);
    }

    /**
     * Helper class for normalized location data
     */
    public static class LocationData {
        public final String code;
        public final String name;

        public LocationData(String code, String name) {
            this.code = code;
            this.name = name;
        }
    }
}
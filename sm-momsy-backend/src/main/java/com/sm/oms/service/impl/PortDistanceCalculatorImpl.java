// src/main/java/com/sm/oms/service/impl/PortDistanceCalculatorImpl.java
package com.sm.oms.service.impl;

import com.sm.oms.domain.entity.Port;
import com.sm.oms.domain.repository.PortRepository;
import com.sm.oms.service.PortDistanceCalculator;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class PortDistanceCalculatorImpl implements PortDistanceCalculator {

    private final PortRepository portRepository;

    @Override
    public BigDecimal calculateDistance(Port port1, Port port2) {
        if (port1 == null || port2 == null) {
            log.debug("Cannot calculate distance: one or both ports are null");
            return BigDecimal.ZERO;
        }

        if (port1.getLatitude() == null || port1.getLongitude() == null ||
            port2.getLatitude() == null || port2.getLongitude() == null) {
            log.debug("Cannot calculate distance: missing coordinates for {} or {}",
                port1.getPortName(), port2.getPortName());
            return BigDecimal.ZERO;
        }

        double lat1 = port1.getLatitude().doubleValue();
        double lon1 = port1.getLongitude().doubleValue();
        double lat2 = port2.getLatitude().doubleValue();
        double lon2 = port2.getLongitude().doubleValue();

        // Haversine formula
        double earthRadiusNm = 3440.065; // Earth radius in nautical miles
        double lat1Rad = Math.toRadians(lat1);
        double lat2Rad = Math.toRadians(lat2);
        double deltaLat = Math.toRadians(lat2 - lat1);
        double deltaLon = Math.toRadians(lon2 - lon1);

        double a = Math.sin(deltaLat / 2) * Math.sin(deltaLat / 2) +
                   Math.cos(lat1Rad) * Math.cos(lat2Rad) *
                   Math.sin(deltaLon / 2) * Math.sin(deltaLon / 2);

        double c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        double distance = earthRadiusNm * c;

        return BigDecimal.valueOf(distance).setScale(2, RoundingMode.HALF_UP);
    }

    @Override
    public DistanceResult calculateJourneyDistances(
        Port origin,
        Port current,
        Port destination
    ) {
        // If current not specified, assume still at origin
        Port effectiveCurrent = current != null ? current : origin;

        BigDecimal totalDistance = calculateDistance(origin, destination);
        BigDecimal distanceTraveled = calculateDistance(origin, effectiveCurrent);
        BigDecimal remainingDistance = calculateDistance(effectiveCurrent, destination);

        log.debug("Journey distances: total={}, traveled={}, remaining={}",
            totalDistance, distanceTraveled, remainingDistance);

        return new DistanceResult(totalDistance, distanceTraveled, remainingDistance);
    }

    @Override
    @Transactional(readOnly = true)
    public Optional<Port> findPortByLocationName(String locationName) {
        if (locationName == null || locationName.trim().isEmpty()) {
            return Optional.empty();
        }

        List<Port> ports = portRepository.searchByPortName(locationName);
        return ports.isEmpty() ? Optional.empty() : Optional.of(ports.get(0));
    }
}
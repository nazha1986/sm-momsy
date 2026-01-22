// src/main/java/com/sm/oms/service/PortDistanceCalculator.java
package com.sm.oms.service;

import com.sm.oms.domain.entity.Port;
import java.math.BigDecimal;
import java.util.Optional;

/**
 * Utility service for calculating distances between ports
 * Uses Haversine formula for great-circle distance
 */
public interface PortDistanceCalculator {

    /**
     * Calculate distance between two ports in nautical miles
     * 
     * @param port1 First port
     * @param port2 Second port
     * @return Distance in nautical miles, or BigDecimal.ZERO if coordinates missing
     */
    BigDecimal calculateDistance(Port port1, Port port2);

    /**
     * Calculate distance between three ports (origin -> current -> destination)
     * 
     * @param origin Origin port
     * @param current Current port
     * @param destination Destination port
     * @return DistanceResult with total, traveled, and remaining distances
     */
    DistanceResult calculateJourneyDistances(Port origin, Port current, Port destination);

    /**
     * Find port by location name (fuzzy matching)
     * 
     * @param locationName Location name to search
     * @return Optional Port if found
     */
    Optional<Port> findPortByLocationName(String locationName);

    /**
     * Result object for journey distance calculations
     */
    class DistanceResult {
        private final BigDecimal totalDistance;
        private final BigDecimal distanceTraveled;
        private final BigDecimal remainingDistance;

        public DistanceResult(
            BigDecimal totalDistance,
            BigDecimal distanceTraveled,
            BigDecimal remainingDistance
        ) {
            this.totalDistance = totalDistance;
            this.distanceTraveled = distanceTraveled;
            this.remainingDistance = remainingDistance;
        }

        public BigDecimal getTotalDistance() {
            return totalDistance;
        }

        public BigDecimal getDistanceTraveled() {
            return distanceTraveled;
        }

        public BigDecimal getRemainingDistance() {
            return remainingDistance;
        }
    }
}
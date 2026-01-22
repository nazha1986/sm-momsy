// src/main/java/com/sm/oms/service/ProgressCalculationService.java
package com.sm.oms.service;

import com.sm.oms.domain.entity.TrackingContainer;
import com.sm.oms.domain.entity.TrackingEvent;
import com.sm.oms.dto.response.TrackingProgressResponse;

import java.util.List;
import java.util.Optional;

/**
 * Service for calculating unified tracking progress
 * Combines milestone, geographic, and time-based progress
 */
public interface ProgressCalculationService {

    /**
     * Calculate unified progress for a tracking container
     * 
     * @param tracking TrackingContainer entity
     * @param events List of tracking events (optional, for better milestone detection)
     * @return Unified progress response
     */
    Optional<TrackingProgressResponse> calculateProgress(
        TrackingContainer tracking,
        List<TrackingEvent> events
    );

    /**
     * Calculate milestone-based progress (0-100)
     * Based on LifecycleState transitions
     * 
     * @param tracking TrackingContainer entity
     * @return Milestone progress percentage
     */
    Double calculateMilestoneProgress(TrackingContainer tracking);

    /**
     * Calculate geographic-based progress (0-100)
     * Based on distance traveled between ports
     * 
     * @param tracking TrackingContainer entity
     * @return Geographic progress percentage
     */
    Double calculateGeographicProgress(TrackingContainer tracking);

    /**
     * Calculate time-based progress (0-100)
     * Based on time elapsed vs total estimated time
     * 
     * @param tracking TrackingContainer entity
     * @return Time progress percentage
     */
    Double calculateTimeProgress(TrackingContainer tracking);
}
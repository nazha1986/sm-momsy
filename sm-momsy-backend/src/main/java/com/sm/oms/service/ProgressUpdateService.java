// ProgressUpdateService.java
package com.sm.oms.service;

import com.sm.oms.domain.entity.TrackingContainer;
import com.sm.oms.dto.response.TrackingProgressResponse;

import java.util.Optional;

/**
 * Service for updating and persisting tracking progress
 * This is called during polling or when tracking data changes
 */
public interface ProgressUpdateService {
    
    /**
     * Calculate and persist progress for a tracking container
     * This should be called whenever tracking data changes (polling, manual update, etc.)
     * 
     * Handles:
     * - Progress calculation
     * - 80% threshold detection for "coming soon" alerts
     * - 100% completion detection and notifications
     * - State transitions when completed
     * 
     * @param tracking TrackingContainer to update
     * @return Updated progress response
     */
    Optional<TrackingProgressResponse> calculateAndPersistProgress(TrackingContainer tracking);
    
    /**
     * Check if 80% threshold was just crossed and create alert if needed
     * Only triggers once per tracking
     * 
     * @param tracking TrackingContainer
     * @param currentProgress Current progress percentage
     * @return true if alert was created
     */
    boolean checkAndHandleProgress80Threshold(TrackingContainer tracking, double currentProgress);
    
    /**
     * Check if 100% was reached and handle completion
     * - Send completion notification
     * - Update lifecycle state to DELIVERED
     * - Mark as completed
     * 
     * @param tracking TrackingContainer
     * @param currentProgress Current progress percentage
     * @return true if completion was handled
     */
    boolean checkAndHandleProgress100Completion(TrackingContainer tracking, double currentProgress);
}
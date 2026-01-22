// src/main/java/com/sm/oms/dto/response/TrackingProgressResponse.java
package com.sm.oms.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Unified tracking progress response
 * Used in both detail view and list view for consistency
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
@Schema(description = "Unified tracking progress information")
public class TrackingProgressResponse {

    // ========== OVERALL PROGRESS ==========
    
    @Schema(description = "Overall completion percentage (0-100)", example = "65.5")
    private Double overallProgress;

    @Schema(description = "Progress breakdown by component")
    private ProgressBreakdown breakdown;

    // ========== MILESTONE INFO ==========
    
    @Schema(description = "Current milestone", example = "In Transit")
    private String currentMilestone;

    @Schema(description = "Next expected milestone", example = "Arrived at Port")
    private String nextMilestone;

    @Schema(description = "Milestones completed count", example = "3")
    private Integer milestonesCompleted;

    @Schema(description = "Total milestones count", example = "8")
    private Integer totalMilestones;

    // ========== GEOGRAPHIC INFO ==========
    
    @Schema(description = "Origin port")
    private PortResponse originPort;

    @Schema(description = "Destination port")
    private PortResponse destinationPort;

    @Schema(description = "Current location (port or other)")
    private GeoLocationResponse currentLocation;

    @Schema(description = "Total distance in nautical miles", example = "1250.50")
    private BigDecimal totalDistance;

    @Schema(description = "Distance traveled in nautical miles", example = "625.25")
    private BigDecimal distanceTraveled;

    @Schema(description = "Remaining distance in nautical miles", example = "625.25")
    private BigDecimal remainingDistance;

    // ========== TIME INFO ==========
    
    @Schema(description = "Container load datetime")
    private LocalDateTime containerLoadDatetime;

    @Schema(description = "Estimated arrival datetime")
    private LocalDateTime estimatedArrival;

    @Schema(description = "Days elapsed since load", example = "12")
    private Integer daysElapsed;

    @Schema(description = "Days remaining until ETA", example = "8")
    private Integer daysRemaining;

    @Schema(description = "Is shipment on schedule")
    private Boolean onSchedule;

    // ========== NESTED CLASSES ==========

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    @JsonInclude(JsonInclude.Include.NON_NULL)
    @Schema(description = "Progress breakdown by component")
    public static class ProgressBreakdown {

        @Schema(description = "Milestone-based progress (0-100)", example = "50.0")
        private Double milestoneProgress;

        @Schema(description = "Geographic-based progress (0-100)", example = "45.0")
        private Double geographicProgress;

        @Schema(description = "Time-based progress (0-100)", example = "60.0")
        private Double timeProgress;

        @Schema(description = "Weight of milestone component", example = "0.4")
        private Double milestoneWeight;

        @Schema(description = "Weight of geographic component", example = "0.4")
        private Double geographicWeight;

        @Schema(description = "Weight of time component", example = "0.2")
        private Double timeWeight;
    }
}
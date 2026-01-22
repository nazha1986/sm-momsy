// src/main/java/com/sm/oms/dto/response/TrackingDetailResponse.java
package com.sm.oms.dto.response;

import com.fasterxml.jackson.annotation.JsonInclude;
import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@JsonInclude(JsonInclude.Include.NON_NULL)
@Schema(description = "Detailed tracking information with events, alerts, and progress")
public class TrackingDetailResponse {

    @Schema(description = "Tracking information")
    private TrackingResponse tracking;

    @Schema(description = "Events timeline (ordered by timestamp DESC)")
    private List<TrackingEventResponse> events;

    @Schema(description = "Active and resolved alerts")
    private List<TrackingAlertResponse> alerts;

    // ✅ SIMPLIFIED: No more JourneyProgress, use unified progress from tracking
    // progress is already in TrackingResponse.progress

    @Schema(description = "Intelligent summary")
    private TrackingSummary summary;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    @JsonInclude(JsonInclude.Include.NON_NULL)
    @Schema(description = "Intelligent tracking summary")
    public static class TrackingSummary {

        @Schema(description = "Current status in plain language")
        private String statusMessage;

        @Schema(description = "Last significant event")
        private String lastEvent;

        @Schema(description = "Next expected action")
        private String nextExpectedAction;

        @Schema(description = "Estimated arrival window")
        private String arrivalWindow;

        @Schema(description = "Key ports in journey")
        private List<String> keyPorts;

        @Schema(description = "Current vessel info")
        private String vesselInfo;

        @Schema(description = "Has delays or issues")
        private Boolean hasIssues;

        @Schema(description = "Issues summary if any")
        private String issuesSummary;
    }
}
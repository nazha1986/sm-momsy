// src/main/java/com/sm/oms/dto/response/TrackingStatsResponse.java
package com.sm.oms.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Tracking statistics")
public class TrackingStatsResponse {

    @Schema(description = "Total active trackings", example = "45")
    private Long totalActive;

    @Schema(description = "Trackings arriving soon (within 7 days)", example = "8")
    private Long arrivingSoon;

    @Schema(description = "Total unresolved alerts", example = "12")
    private Long totalAlerts;

    @Schema(description = "Breakdown by carrier")
    private Map<String, Long> byCarrier;

    @Schema(description = "Breakdown by system state")
    private Map<String, Long> byStatus;
}

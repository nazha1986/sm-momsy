// src/main/java/com/sm/oms/dto/response/UserStatsResponse.java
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
@Schema(description = "User statistics")
public class UserStatsResponse {

    @Schema(description = "Total active users", example = "45")
    private Long totalActive;

    @Schema(description = "Breakdown by role")
    private RoleBreakdown roleBreakdown;

    @Schema(description = "Users online now", example = "12")
    private Long onlineNow;

    @Schema(description = "Users logged in last 24 hours", example = "28")
    private Long last24Hours;
    
    @Schema(description = "Users logged in last year", example = "28")
    private Long lastYear;
    
    @Schema(description = "Users inactive over 30 days", example = "5")
    private Long inactiveOver30Days;

    @Schema(description = "Users with security alerts", example = "2")
    private Long securityAlerts;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    @Schema(description = "User count by role")
    public static class RoleBreakdown {
        @Schema(description = "Number of admins", example = "3")
        private Long admin;

        @Schema(description = "Number of operators", example = "35")
        private Long operator;

        @Schema(description = "Number of viewers", example = "7")
        private Long viewer;
    }
}
// src/main/java/com/sm/oms/dto/request/TrackingFilterRequest.java
package com.sm.oms.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import com.sm.oms.domain.entity.enums.LifecycleState;
import com.sm.oms.domain.entity.enums.SystemState;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Filters for tracking search")
public class TrackingFilterRequest {

    @Schema(description = "Search term for tracking number, description, origin, destination", example = "MAEU")
    private String search;

    @Schema(description = "Filter by carrier ID", example = "123e4567-e89b-12d3-a456-426614174000")
    private UUID carrierId;

    @Schema(description = "Filter by system state", example = "TRACKING_ACTIVE")
    private SystemState systemState;

    @Schema(description = "Filter by lifecycle state", example = "IN_TRANSIT")
    private LifecycleState lifecycleState;

    @Schema(description = "Filter by location IDs", example = "[\"123e4567-e89b-12d3-a456-426614174000\"]")
    private List<UUID> locationIds;

    @Schema(description = "Filter by created from date")
    private LocalDateTime createdFrom;

    @Schema(description = "Filter by created to date")
    private LocalDateTime createdTo;

    @Schema(description = "Filter by has alerts", example = "true")
    private Boolean hasAlerts;

    @Schema(description = "Filter by ETA within days", example = "7")
    private Integer etaDays;
}

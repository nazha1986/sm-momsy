// src/main/java/com/sm/oms/dto/request/UpdateTrackingRequest.java
package com.sm.oms.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import com.sm.oms.domain.entity.enums.LifecycleState;
import com.sm.oms.domain.entity.enums.SystemState;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Request to update tracking container")
public class UpdateTrackingRequest {

    @Schema(description = "Description", example = "Client ABC - Olive Oil")
    @Size(max = 500, message = "Description must not exceed 500 characters")
    private String description;

    // ✅ PULITO: Port come oggetti completi
    @Schema(description = "Origin port")
    @Valid
    private PortRequest originPort;

    @Schema(description = "Destination port")
    @Valid
    private PortRequest destinationPort;

    @Schema(description = "System state", example = "TRACKING_PAUSED")
    private SystemState systemState;

    @Schema(description = "Pause reason", example = "Customs inspection")
    private String pauseReason;

    @Schema(description = "Lifecycle state", example = "IN_TRANSIT")
    private LifecycleState lifecycleState;

    @Schema(description = "Primary location ID", 
            example = "123e4567-e89b-12d3-a456-426614174000")
    private UUID primaryLocationId;

    @Schema(description = "All location IDs (replaces existing)", 
            example = "[\"123e4567-e89b-12d3-a456-426614174000\"]")
    private List<UUID> locationIds;

    @Schema(description = "Configuration")
    private Map<String, Object> config;

    @Schema(description = "Completion notes", example = "Delivered successfully")
    private String completionNotes;

    @Schema(description = "Completed at timestamp")
    private LocalDateTime completedAt;

    @Schema(description = "Container load date and time", 
            example = "2026-10-20T14:30:00")
    private LocalDateTime containerLoadDatetime;
}
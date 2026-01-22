// src/main/java/com/sm/oms/dto/request/CreateTrackingRequest.java
package com.sm.oms.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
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
@Schema(description = "Request to create a new tracking container")
public class CreateTrackingRequest {

    @Schema(description = "Tracking number (container/B/L number)", 
            example = "MAEU1234567", 
            requiredMode = Schema.RequiredMode.REQUIRED)
    @NotBlank(message = "Tracking number is required")
    @Size(max = 50, message = "Tracking number must not exceed 50 characters")
    private String trackingNumber;

    @Schema(description = "Carrier ID", 
            example = "123e4567-e89b-12d3-a456-426614174000", 
            requiredMode = Schema.RequiredMode.REQUIRED)
    @NotNull(message = "Carrier is required")
    private UUID carrierId;

    @Schema(description = "Description", example = "Client ABC - Olive Oil")
    @Size(max = 500, message = "Description must not exceed 500 characters")
    private String description;

    // ✅ PULITO: Port come oggetti completi
    @Schema(description = "Origin port", requiredMode = Schema.RequiredMode.REQUIRED)
    @NotNull(message = "Origin port is required")
    @Valid
    private PortRequest originPort;

    @Schema(description = "Destination port", requiredMode = Schema.RequiredMode.REQUIRED)
    @NotNull(message = "Destination port is required")
    @Valid
    private PortRequest destinationPort;

    @Schema(description = "Primary location ID", 
            example = "123e4567-e89b-12d3-a456-426614174000", 
            requiredMode = Schema.RequiredMode.REQUIRED)
    @NotNull(message = "Primary location is required")
    private UUID primaryLocationId;

    @Schema(description = "Additional location IDs (optional)", 
            example = "[\"123e4567-e89b-12d3-a456-426614174001\"]")
    private List<UUID> locationIds;

    @Schema(description = "Configuration (max_duration_days, check_frequency, notifications)", 
            requiredMode = Schema.RequiredMode.REQUIRED)
    @NotNull(message = "Configuration is required")
    private Map<String, Object> config;

    @Schema(description = "Container load date and time. If not provided, current timestamp will be used.", 
            example = "2026-10-20T14:30:00")
    private LocalDateTime containerLoadDatetime;
}
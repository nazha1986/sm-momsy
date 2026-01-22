// src/main/java/com/sm/oms/dto/request/AuditLogFilterRequest.java
package com.sm.oms.dto.request;

import io.swagger.v3.oas.annotations.media.Schema;
import com.sm.oms.domain.entity.enums.AuditActionType;
import com.sm.oms.domain.entity.enums.AuditCriticality;
import com.sm.oms.domain.entity.enums.AuditResourceType;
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
@Schema(description = "Filters for audit log search")
public class AuditLogFilterRequest {

    @Schema(description = "Search in message, entity type, request URL", example = "password")
    private String search;

    @Schema(description = "Filter by user ID", example = "123e4567-e89b-12d3-a456-426614174000")
    private UUID userId;

    @Schema(description = "Filter by location ID", example = "123e4567-e89b-12d3-a456-426614174000")
    private UUID locationId;

    @Schema(description = "Filter by single action type", example = "CREATE")
    private AuditActionType action;

    @Schema(description = "Filter by multiple action types", example = "[\"CREATE\", \"UPDATE\", \"DELETE\"]")
    private List<AuditActionType> actions;

    @Schema(description = "Filter by single criticality level", example = "HIGH")
    private AuditCriticality criticality;

    @Schema(description = "Filter by multiple criticality levels", example = "[\"HIGH\", \"CRITICAL\"]")
    private List<AuditCriticality> criticalities;

    @Schema(description = "Filter by single resource type", example = "USERS")
    private AuditResourceType resourceType;

    @Schema(description = "Filter by multiple resource types", example = "[\"USERS\", \"TRACK_CONTAINER\"]")
    private List<AuditResourceType> resourceTypes;

    @Schema(description = "Filter by entity type", example = "User")
    private String entityType;

    @Schema(description = "Filter by entity ID", example = "123e4567-e89b-12d3-a456-426614174000")
    private UUID entityId;

    @Schema(description = "Filter by IP address", example = "192.168.1.1")
    private String ipAddress;

    @Schema(description = "Filter by date from (ISO format)", example = "2026-01-01T00:00:00")
    private LocalDateTime dateFrom;

    @Schema(description = "Filter by date to (ISO format)", example = "2026-12-31T23:59:59")
    private LocalDateTime dateTo;
}
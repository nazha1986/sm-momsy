// AuditLogResponse.java
package com.sm.oms.dto.response;

import io.swagger.v3.oas.annotations.media.Schema;
import com.sm.oms.domain.entity.enums.AuditActionType;
import com.sm.oms.domain.entity.enums.AuditCriticality;
import com.sm.oms.domain.entity.enums.AuditResourceType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
@Schema(description = "Audit log response")
public class AuditLogResponse {

    @Schema(description = "Audit log ID")
    private UUID id;

    @Schema(description = "User ID who performed the action")
    private UUID userId;

    @Schema(description = "User full name")
    private String userName;

    @Schema(description = "User email")
    private String userEmail;

    @Schema(description = "Location ID")
    private UUID locationId;

    @Schema(description = "Location name")
    private String locationName;

    @Schema(description = "Action type")
    private AuditActionType action;

    @Schema(description = "Criticality level")
    private AuditCriticality criticality;

    @Schema(description = "Resource type")
    private AuditResourceType resourceType;

    @Schema(description = "Entity type")
    private String entityType;

    @Schema(description = "Entity ID")
    private UUID entityId;

    @Schema(description = "Old values (JSON)")
    private Map<String, Object> oldValues;

    @Schema(description = "New values (JSON)")
    private Map<String, Object> newValues;

    @Schema(description = "Changes summary")
    private String changesSummary;

    @Schema(description = "Human-readable message")
    private String message;

    @Schema(description = "IP address")
    private String ipAddress;

    @Schema(description = "User agent")
    private String userAgent;

    @Schema(description = "Request URL")
    private String requestUrl;

    @Schema(description = "Request method")
    private String requestMethod;

    @Schema(description = "Created at timestamp")
    private LocalDateTime createdAt;
}
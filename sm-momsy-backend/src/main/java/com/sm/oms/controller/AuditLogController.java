// src/main/java/com/sm/oms/controller/AuditLogController.java
package com.sm.oms.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.sm.oms.domain.entity.enums.AuditActionType;
import com.sm.oms.domain.entity.enums.AuditCriticality;
import com.sm.oms.domain.entity.enums.AuditResourceType;
import com.sm.oms.dto.request.AuditLogFilterRequest;
import com.sm.oms.dto.response.AuditLogResponse;
import com.sm.oms.dto.response.AuditStatsResponse;
import com.sm.oms.service.AuditLogService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/v1/audit")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Audit Logs", description = "Audit log management and viewing")
public class AuditLogController {

    private final AuditLogService auditLogService;

    // ============================================
    // STATISTICS ENDPOINT
    // ============================================

    @GetMapping("/stats")
    @Operation(
        summary = "Get audit statistics",
        description = "Retrieve comprehensive audit statistics for dashboard widgets"
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Statistics retrieved successfully",
            content = @Content(schema = @Schema(implementation = AuditStatsResponse.class))
        ),
        @ApiResponse(
            responseCode = "403",
            description = "Access denied - Admin role required"
        )
    })
    public ResponseEntity<AuditStatsResponse> getAuditStats() {
        log.info("Fetching audit statistics");
        AuditStatsResponse response = auditLogService.getAuditStats();
        log.info("Audit statistics retrieved - Total logs: {}, Last 24h: {}, Last 7d: {}, Last 30d: {}",
            response.getTotalAuditLogs(),
            response.getLast24Hours(),
            response.getLast7Days(),
            response.getLast30Days());
        return ResponseEntity.ok(response);
    }

    // ============================================
    // FILTERED LIST ENDPOINT
    // ============================================

    @GetMapping
    @Operation(
        summary = "Get all audit logs with filters",
        description = "Retrieve paginated and filtered audit logs"
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Audit logs retrieved successfully")
    })
    public ResponseEntity<Page<AuditLogResponse>> getAllAuditLogs(
        @Parameter(description = "Search in message, entity type, request URL")
        @RequestParam(required = false) String search,

        @Parameter(description = "Filter by user ID")
        @RequestParam(required = false) UUID userId,

        @Parameter(description = "Filter by location ID")
        @RequestParam(required = false) UUID locationId,

        @Parameter(description = "Filter by single action type")
        @RequestParam(required = false) AuditActionType action,

        @Parameter(description = "Filter by multiple action types")
        @RequestParam(required = false) List<AuditActionType> actions,

        @Parameter(description = "Filter by single criticality level")
        @RequestParam(required = false) AuditCriticality criticality,

        @Parameter(description = "Filter by multiple criticality levels")
        @RequestParam(required = false) List<AuditCriticality> criticalities,

        @Parameter(description = "Filter by single resource type")
        @RequestParam(required = false) AuditResourceType resourceType,

        @Parameter(description = "Filter by multiple resource types")
        @RequestParam(required = false) List<AuditResourceType> resourceTypes,

        @Parameter(description = "Filter by entity type")
        @RequestParam(required = false) String entityType,

        @Parameter(description = "Filter by entity ID")
        @RequestParam(required = false) UUID entityId,

        @Parameter(description = "Filter by IP address")
        @RequestParam(required = false) String ipAddress,

        @Parameter(description = "Filter by date from (ISO format)")
        @RequestParam(required = false)
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime dateFrom,

        @Parameter(description = "Filter by date to (ISO format)")
        @RequestParam(required = false)
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime dateTo,

        @Parameter(description = "Page number (0-indexed)")
        @RequestParam(defaultValue = "0") int page,

        @Parameter(description = "Page size")
        @RequestParam(defaultValue = "50") int size,

        @Parameter(description = "Sort field")
        @RequestParam(defaultValue = "createdAt") String sortBy,

        @Parameter(description = "Sort direction (ASC or DESC)")
        @RequestParam(defaultValue = "DESC") String sortDirection
    ) {
        // Build filter request
        AuditLogFilterRequest filters = AuditLogFilterRequest.builder()
            .search(search)
            .userId(userId)
            .locationId(locationId)
            .action(action)
            .actions(actions)
            .criticality(criticality)
            .criticalities(criticalities)
            .resourceType(resourceType)
            .resourceTypes(resourceTypes)
            .entityType(entityType)
            .entityId(entityId)
            .ipAddress(ipAddress)
            .dateFrom(dateFrom)
            .dateTo(dateTo)
            .build();

        // Build pageable
        Sort.Direction direction = sortDirection.equalsIgnoreCase("ASC")
            ? Sort.Direction.ASC
            : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(page, size, Sort.by(direction, sortBy));

        log.info("Fetching audit logs - page: {}, size: {}, filters: {}", page, size, filters);

        Page<AuditLogResponse> logs = auditLogService.getAllAuditLogs(filters, pageable);

        log.info("Retrieved {} audit logs out of {} total", logs.getContent().size(), logs.getTotalElements());

        return ResponseEntity.ok(logs);
    }

    // ============================================
    // EXISTING SPECIFIC ENDPOINTS
    // ============================================

    @GetMapping("/user/{userId}")
    @Operation(
        summary = "Get audit logs by user",
        description = "Retrieve audit logs for a specific user"
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "User audit logs retrieved successfully")
    })
    public ResponseEntity<Page<AuditLogResponse>> getAuditLogsByUser(
        @Parameter(description = "User ID", required = true)
        @PathVariable UUID userId,

        @Parameter(description = "Page number")
        @RequestParam(defaultValue = "0") int page,

        @Parameter(description = "Page size")
        @RequestParam(defaultValue = "50") int size
    ) {
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<AuditLogResponse> logs = auditLogService.getAuditLogsByUser(userId, pageable);
        log.info("Retrieved {} audit logs for user {}", logs.getTotalElements(), userId);
        return ResponseEntity.ok(logs);
    }

    @GetMapping("/entity/{entityType}/{entityId}")
    @Operation(
        summary = "Get entity timeline",
        description = "Get complete audit trail for an entity"
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Entity timeline retrieved successfully")
    })
    public ResponseEntity<List<AuditLogResponse>> getEntityTimeline(
        @Parameter(description = "Entity type", required = true, example = "User")
        @PathVariable String entityType,

        @Parameter(description = "Entity ID", required = true)
        @PathVariable UUID entityId
    ) {
        List<AuditLogResponse> timeline = auditLogService.getEntityTimeline(entityType, entityId);
        log.info("Retrieved {} audit logs for entity {} with id {}", timeline.size(), entityType, entityId);
        return ResponseEntity.ok(timeline);
    }

    @GetMapping("/user/{userId}/activity")
    @Operation(
        summary = "Get user activity in period",
        description = "Get user activity between dates"
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "User activity retrieved successfully")
    })
    public ResponseEntity<List<AuditLogResponse>> getUserActivity(
        @Parameter(description = "User ID", required = true)
        @PathVariable UUID userId,

        @Parameter(description = "Start date (ISO format)")
        @RequestParam
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime startDate,

        @Parameter(description = "End date (ISO format)")
        @RequestParam
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime endDate
    ) {
        List<AuditLogResponse> activity = auditLogService.getUserActivityInPeriod(userId, startDate, endDate);
        log.info("Retrieved {} audit logs for user {} between {} and {}",
            activity.size(), userId, startDate, endDate);
        return ResponseEntity.ok(activity);
    }

    @GetMapping("/action/{action}")
    @Operation(
        summary = "Get recent actions by type",
        description = "Get recent audit logs by action type"
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Action logs retrieved successfully")
    })
    public ResponseEntity<List<AuditLogResponse>> getRecentActionsByType(
        @Parameter(description = "Action type", required = true)
        @PathVariable AuditActionType action,

        @Parameter(description = "Since when (ISO format)")
        @RequestParam
        @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime since
    ) {
        List<AuditLogResponse> logs = auditLogService.getRecentActionsByType(action, since);
        log.info("Retrieved {} audit logs for action {} since {}", logs.size(), action, since);
        return ResponseEntity.ok(logs);
    }
}
package com.sm.oms.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.sm.oms.audit.Auditable;
import com.sm.oms.domain.entity.enums.AlertSeverity;
import com.sm.oms.domain.entity.enums.AlertType;
import com.sm.oms.domain.entity.enums.AuditActionType;
import com.sm.oms.domain.entity.enums.AuditCriticality;
import com.sm.oms.domain.entity.enums.AuditResourceType;
import com.sm.oms.dto.response.TrackingAlertResponse;
import com.sm.oms.exception.ErrorResponse;
import com.sm.oms.security.permissions.HasPermission;
import com.sm.oms.service.TrackingAlertService;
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
@RequestMapping("/api/v1/alerts")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'VIEWER')")
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Tracking Alerts", description = "Alert management for tracking containers")
public class TrackingAlertController {

    private final TrackingAlertService alertService;

    // ============================================
    // READ OPERATIONS - NO AUDIT
    // ============================================

    @GetMapping
    @HasPermission(resource = "track_container", action = "view")
    @Operation(
        summary = "Get all alerts",
        description = "Retrieve paginated list of alerts with filters"
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Alerts retrieved successfully"),
        @ApiResponse(
            responseCode = "403",
            description = "Access denied",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<Page<TrackingAlertResponse>> getAllAlerts(
        @Parameter(description = "Filter by severity")
        @RequestParam(required = false) AlertSeverity severity,
        @Parameter(description = "Filter by alert type")
        @RequestParam(required = false) AlertType alertType,
        @Parameter(description = "Filter by resolved status")
        @RequestParam(required = false) Boolean resolved,
        @Parameter(description = "Filter by date from")
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime dateFrom,
        @Parameter(description = "Filter by date to")
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime dateTo,
        @Parameter(description = "Page number")
        @RequestParam(defaultValue = "0") int page,
        @Parameter(description = "Page size")
        @RequestParam(defaultValue = "50") int size,
        @Parameter(description = "Sort field")
        @RequestParam(defaultValue = "createdAt") String sortBy,
        @Parameter(description = "Sort direction")
        @RequestParam(defaultValue = "DESC") String sortDirection
    ) {
        Sort.Direction direction = sortDirection.equalsIgnoreCase("ASC")
            ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(page, size, Sort.by(direction, sortBy));

        Page<TrackingAlertResponse> response = alertService.getAllAlerts(
            severity, alertType, resolved, dateFrom, dateTo, pageable
        );

        return ResponseEntity.ok(response);
    }

    @GetMapping("/unresolved")
    @HasPermission(resource = "track_container", action = "view")
    @Operation(
        summary = "Get unresolved alerts",
        description = "Retrieve all unresolved alerts for current user's locations"
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Unresolved alerts retrieved successfully")
    })
    public ResponseEntity<List<TrackingAlertResponse>> getUnresolvedAlerts(
        @Parameter(description = "Max results")
        @RequestParam(defaultValue = "50") Integer limit
    ) {
        List<TrackingAlertResponse> response = alertService.getUnresolvedAlerts(limit);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/tracking/{trackingId}")
    @HasPermission(resource = "track_container", action = "view")
    @Operation(
        summary = "Get alerts by tracking ID",
        description = "Retrieve all alerts for a specific tracking"
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Alerts retrieved successfully"),
        @ApiResponse(
            responseCode = "404",
            description = "Tracking not found",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<List<TrackingAlertResponse>> getAlertsByTrackingId(
        @Parameter(description = "Tracking ID", required = true)
        @PathVariable UUID trackingId
    ) {
        List<TrackingAlertResponse> response = alertService.getAlertsByTrackingId(trackingId);
        return ResponseEntity.ok(response);
    }

    // ============================================
    // UPDATE OPERATIONS - WITH AUDIT
    // ============================================

    @PostMapping("/{alertId}/resolve")
    @HasPermission(resource = "track_container", action = "edit")
    @Auditable(
        value = AuditActionType.ALERT_RESOLVE,
        resourceType = AuditResourceType.ALERTS,
        criticality = AuditCriticality.LOW,
        entityType = "TrackingAlert",
        entityIdParam = "#alertId",
        messageTemplate = "User {user} resolved alert {entityId}"
    )
    @Operation(
        summary = "Resolve alert",
        description = "Mark an alert as resolved"
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Alert resolved successfully"),
        @ApiResponse(
            responseCode = "404",
            description = "Alert not found",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<Void> resolveAlert(
        @Parameter(description = "Alert ID", required = true)
        @PathVariable UUID alertId
    ) {
        alertService.resolveAlert(alertId);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{alertId}/mark-read")
    @HasPermission(resource = "track_container", action = "view")
    @Operation(
        summary = "Mark alert as read",
        description = "Mark an alert as read for current user (no audit - too frequent)"
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Alert marked as read successfully")
    })
    public ResponseEntity<Void> markAlertAsRead(
        @Parameter(description = "Alert ID", required = true)
        @PathVariable UUID alertId
    ) {
        alertService.markAlertAsRead(alertId);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/bulk/resolve")
    @HasPermission(resource = "track_container", action = "edit")
    @Auditable(
        value = AuditActionType.BULK_UPDATE,
        resourceType = AuditResourceType.ALERTS,
        criticality = AuditCriticality.MEDIUM,
        entityType = "TrackingAlert",
        messageTemplate = "User {user} resolved {details} alerts",
        detailsParams = {"#alertIds.size()"}
    )
    @Operation(
        summary = "Bulk resolve alerts",
        description = "Resolve multiple alerts at once"
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Alerts resolved successfully")
    })
    public ResponseEntity<Void> bulkResolveAlerts(
        @Parameter(description = "List of alert IDs", required = true)
        @RequestParam List<UUID> alertIds
    ) {
        alertService.bulkResolveAlerts(alertIds);
        return ResponseEntity.ok().build();
    }
}
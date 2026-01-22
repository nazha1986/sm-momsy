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
import com.sm.oms.domain.entity.enums.*;
import com.sm.oms.dto.request.BulkTrackingRequest;
import com.sm.oms.dto.request.CreateTrackingRequest;
import com.sm.oms.dto.request.UpdateTrackingRequest;
import com.sm.oms.dto.response.*;
import com.sm.oms.exception.ErrorResponse;
import com.sm.oms.security.permissions.HasPermission;
import com.sm.oms.service.TrackingService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/v1/trackings")
@RequiredArgsConstructor
@PreAuthorize("hasAnyRole('ADMIN', 'OPERATOR', 'VIEWER')")
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Track Container", description = "Container tracking management")
public class TrackingController {

    private final TrackingService trackingService;

    // ============================================
    // READ OPERATIONS - NO AUDIT
    // ============================================

    @GetMapping
    @HasPermission(resource = "track_container", action = "view")
    @Operation(
        summary = "Get all trackings",
        description = "Retrieve a paginated list of trackings with optional filters"
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Trackings retrieved successfully",
            content = @Content(schema = @Schema(implementation = PageResponse.class))
        ),
        @ApiResponse(
            responseCode = "403",
            description = "Access denied",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<PageResponse<TrackingResponse>> getAllTrackings(
        @Parameter(description = "Search term") 
        @RequestParam(required = false) String search,
        @Parameter(description = "Filter by carrier ID") 
        @RequestParam(required = false) UUID carrierId,
        @Parameter(description = "Filter by system state") 
        @RequestParam(required = false) SystemState systemState,
        @Parameter(description = "Filter by lifecycle state") 
        @RequestParam(required = false) LifecycleState lifecycleState,
        @Parameter(description = "Filter by location IDs") 
        @RequestParam(required = false) List<UUID> locationIds,
        @Parameter(description = "Filter by created from date") 
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime createdFrom,
        @Parameter(description = "Filter by created to date") 
        @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime createdTo,
        @Parameter(description = "Filter by has alerts") 
        @RequestParam(required = false) Boolean hasAlerts,
        @Parameter(description = "Filter by ETA within days") 
        @RequestParam(required = false) Integer etaDays,
        @Parameter(description = "Page number") 
        @RequestParam(defaultValue = "0") int page,
        @Parameter(description = "Page size") 
        @RequestParam(defaultValue = "25") int size,
        @Parameter(description = "Sort field") 
        @RequestParam(defaultValue = "createdAt") String sortBy,
        @Parameter(description = "Sort direction") 
        @RequestParam(defaultValue = "DESC") String sortDirection
    ) {
        Sort.Direction direction = sortDirection.equalsIgnoreCase("ASC") 
            ? Sort.Direction.ASC : Sort.Direction.DESC;
        Pageable pageable = PageRequest.of(page, size, Sort.by(direction, sortBy));

        PageResponse<TrackingResponse> response = trackingService.getAllTrackings(
            search, carrierId, systemState, lifecycleState, locationIds,
            createdFrom, createdTo, hasAlerts, etaDays, pageable
        );

        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}")
    @HasPermission(resource = "track_container", action = "view")
    @Operation(
        summary = "Get tracking by ID",
        description = "Retrieve tracking information by ID"
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Tracking retrieved successfully",
            content = @Content(schema = @Schema(implementation = TrackingResponse.class))
        ),
        @ApiResponse(
            responseCode = "404",
            description = "Tracking not found",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<TrackingResponse> getTrackingById(
        @Parameter(description = "Tracking ID", required = true) 
        @PathVariable UUID id
    ) {
        TrackingResponse response = trackingService.getTrackingById(id);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{id}/detail")
    @HasPermission(resource = "track_container", action = "view")
    @Operation(
        summary = "Get tracking detail",
        description = "Retrieve detailed tracking information with events and alerts"
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Tracking detail retrieved successfully",
            content = @Content(schema = @Schema(implementation = TrackingDetailResponse.class))
        ),
        @ApiResponse(
            responseCode = "404",
            description = "Tracking not found",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<TrackingDetailResponse> getTrackingDetail(
        @Parameter(description = "Tracking ID", required = true) 
        @PathVariable UUID id
    ) {
        TrackingDetailResponse response = trackingService.getTrackingDetail(id);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/stats")
    @HasPermission(resource = "track_container", action = "view")
    @Operation(
        summary = "Get tracking statistics",
        description = "Retrieve aggregated statistics about trackings"
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Statistics retrieved successfully",
            content = @Content(schema = @Schema(implementation = TrackingStatsResponse.class))
        )
    })
    public ResponseEntity<TrackingStatsResponse> getTrackingStats() {
        TrackingStatsResponse response = trackingService.getTrackingStats();
        return ResponseEntity.ok(response);
    }

    @GetMapping("/alerts/active")
    @HasPermission(resource = "track_container", action = "view")
    @Operation(
        summary = "Get active alerts",
        description = "Retrieve active alerts for widget"
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Active alerts retrieved successfully")
    })
    public ResponseEntity<List<TrackingAlertResponse>> getActiveAlerts(
        @Parameter(description = "Max results") 
        @RequestParam(defaultValue = "50") Integer limit
    ) {
        List<TrackingAlertResponse> response = trackingService.getActiveAlerts(limit);
        return ResponseEntity.ok(response);
    }

    @GetMapping("/arriving-soon")
    @HasPermission(resource = "track_container", action = "view")
    @Operation(
        summary = "Get trackings arriving soon",
        description = "Retrieve trackings arriving soon for widget"
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Arriving soon trackings retrieved successfully")
    })
    public ResponseEntity<List<TrackingResponse>> getArrivingSoon(
        @Parameter(description = "Days threshold") 
        @RequestParam(defaultValue = "30") Integer daysThreshold,
        @Parameter(description = "Max results") 
        @RequestParam(defaultValue = "50") Integer limit
    ) {
        List<TrackingResponse> response = trackingService.getArrivingSoon(daysThreshold, limit);
        return ResponseEntity.ok(response);
    }

    // ============================================
    // CREATE OPERATIONS - WITH AUDIT
    // ============================================

    @PostMapping
    @HasPermission(resource = "track_container", action = "create")
    @Auditable(
        value = AuditActionType.CREATE,
        resourceType = AuditResourceType.TRACK_CONTAINER,
        criticality = AuditCriticality.MEDIUM,
        entityType = "TrackingContainer",
        entityIdParam = "#result.body.id",
        messageTemplate = "User {user} created new tracking {details}",
        detailsParams = {"#result.body.trackingNumber", "#result.body.carrier.name"},
        includeNewValues = true
    )
    @Operation(
        summary = "Create new tracking",
        description = "Create a new container tracking"
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "201",
            description = "Tracking created successfully",
            content = @Content(schema = @Schema(implementation = TrackingResponse.class))
        ),
        @ApiResponse(
            responseCode = "400",
            description = "Validation error",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        ),
        @ApiResponse(
            responseCode = "409",
            description = "Tracking number already exists",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<TrackingResponse> createTracking(
        @Valid @RequestBody CreateTrackingRequest request
    ) {
        TrackingResponse response = trackingService.createTracking(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    // ============================================
    // UPDATE OPERATIONS - WITH AUDIT
    // ============================================

    @PutMapping("/{id}")
    @HasPermission(resource = "track_container", action = "edit")
    @Auditable(
        value = AuditActionType.UPDATE,
        resourceType = AuditResourceType.TRACK_CONTAINER,
        criticality = AuditCriticality.MEDIUM,
        entityType = "TrackingContainer",
        entityIdParam = "#id",
        messageTemplate = "User {user} updated tracking {entityId}",
        includeOldValues = true,
        includeNewValues = true
    )
    @Operation(
        summary = "Update tracking",
        description = "Update an existing tracking"
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Tracking updated successfully",
            content = @Content(schema = @Schema(implementation = TrackingResponse.class))
        ),
        @ApiResponse(
            responseCode = "404",
            description = "Tracking not found",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<TrackingResponse> updateTracking(
        @Parameter(description = "Tracking ID", required = true) 
        @PathVariable UUID id,
        @Valid @RequestBody UpdateTrackingRequest request
    ) {
        TrackingResponse response = trackingService.updateTracking(id, request);
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/{id}/pause")
    @HasPermission(resource = "track_container", action = "edit")
    @Auditable(
        value = AuditActionType.TRACKING_PAUSE,
        resourceType = AuditResourceType.TRACK_CONTAINER,
        criticality = AuditCriticality.MEDIUM,
        entityType = "TrackingContainer",
        entityIdParam = "#id",
        messageTemplate = "User {user} paused tracking {entityId} - Reason: {details}",
        detailsParams = {"#pauseReason != null ? #pauseReason : 'Manual pause'"}
    )
    @Operation(
        summary = "Pause tracking",
        description = "Pause a tracking"
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Tracking paused successfully",
            content = @Content(schema = @Schema(implementation = TrackingResponse.class))
        )
    })
    public ResponseEntity<TrackingResponse> pauseTracking(
        @Parameter(description = "Tracking ID", required = true) 
        @PathVariable UUID id,
        @Parameter(description = "Pause reason") 
        @RequestParam(required = false) String pauseReason
    ) {
        TrackingResponse response = trackingService.pauseTracking(id, pauseReason);
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/{id}/resume")
    @HasPermission(resource = "track_container", action = "edit")
    @Auditable(
        value = AuditActionType.TRACKING_RESUME,
        resourceType = AuditResourceType.TRACK_CONTAINER,
        criticality = AuditCriticality.MEDIUM,
        entityType = "TrackingContainer",
        entityIdParam = "#id",
        messageTemplate = "User {user} resumed tracking {entityId}"
    )
    @Operation(
        summary = "Resume tracking",
        description = "Resume a paused tracking"
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Tracking resumed successfully",
            content = @Content(schema = @Schema(implementation = TrackingResponse.class))
        )
    })
    public ResponseEntity<TrackingResponse> resumeTracking(
        @Parameter(description = "Tracking ID", required = true) 
        @PathVariable UUID id
    ) {
        TrackingResponse response = trackingService.resumeTracking(id);
        return ResponseEntity.ok(response);
    }

    @PatchMapping("/{id}/complete")
    @HasPermission(resource = "track_container", action = "edit")
    @Auditable(
        value = AuditActionType.TRACKING_COMPLETE,
        resourceType = AuditResourceType.TRACK_CONTAINER,
        criticality = AuditCriticality.MEDIUM,
        entityType = "TrackingContainer",
        entityIdParam = "#id",
        messageTemplate = "User {user} marked tracking {entityId} as completed",
        detailsParams = {"#completionNotes != null ? #completionNotes : ''"}
    )
    @Operation(
        summary = "Complete tracking",
        description = "Mark a tracking as completed"
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Tracking completed successfully",
            content = @Content(schema = @Schema(implementation = TrackingResponse.class))
        )
    })
    public ResponseEntity<TrackingResponse> completeTracking(
        @Parameter(description = "Tracking ID", required = true) 
        @PathVariable UUID id,
        @Parameter(description = "Completion notes") 
        @RequestParam(required = false) String completionNotes
    ) {
        TrackingResponse response = trackingService.completeTracking(id, completionNotes);
        return ResponseEntity.ok(response);
    }

    @PostMapping("/{id}/refresh")
    @HasPermission(resource = "track_container", action = "view")
    @Auditable(
        value = AuditActionType.MANUAL_REFRESH,
        resourceType = AuditResourceType.TRACK_CONTAINER,
        criticality = AuditCriticality.LOW,
        entityType = "TrackingContainer",
        entityIdParam = "#id",
        messageTemplate = "User {user} manually refreshed tracking {entityId}"
    )
    @Operation(
        summary = "Refresh tracking",
        description = "Refresh tracking data from carrier"
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Tracking refreshed successfully",
            content = @Content(schema = @Schema(implementation = TrackingResponse.class))
        )
    })
    public ResponseEntity<TrackingResponse> refreshTracking(
        @Parameter(description = "Tracking ID", required = true) 
        @PathVariable UUID id
    ) {
        TrackingResponse response = trackingService.refreshTracking(id);
        return ResponseEntity.ok(response);
    }

    // ============================================
    // DELETE OPERATIONS - WITH AUDIT
    // ============================================

    @DeleteMapping("/{id}")
    @HasPermission(resource = "track_container", action = "delete")
    @Auditable(
        value = AuditActionType.DELETE,
        resourceType = AuditResourceType.TRACK_CONTAINER,
        criticality = AuditCriticality.HIGH,
        entityType = "TrackingContainer",
        entityIdParam = "#id",
        messageTemplate = "User {user} deleted tracking {entityId}",
        includeOldValues = true
    )
    @Operation(
        summary = "Delete tracking",
        description = "Soft delete a tracking"
    )
    @ApiResponses({
        @ApiResponse(responseCode = "204", description = "Tracking deleted successfully"),
        @ApiResponse(
            responseCode = "404",
            description = "Tracking not found",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<Void> deleteTracking(
        @Parameter(description = "Tracking ID", required = true) 
        @PathVariable UUID id
    ) {
        trackingService.deleteTracking(id);
        return ResponseEntity.noContent().build();
    }

    // ============================================
    // BULK OPERATIONS - WITH AUDIT
    // ============================================

    @PostMapping("/bulk/update")
    @HasPermission(resource = "track_container", action = "edit")
    @Auditable(
        value = AuditActionType.BULK_UPDATE,
        resourceType = AuditResourceType.TRACK_CONTAINER,
        criticality = AuditCriticality.HIGH,
        entityType = "TrackingContainer",
        messageTemplate = "User {user} performed bulk update on {details} trackings",
        detailsParams = {"#request.trackingIds.size()"}
    )
    @Operation(
        summary = "Bulk update trackings",
        description = "Update multiple trackings at once"
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Trackings updated successfully")
    })
    public ResponseEntity<Map<String, Object>> bulkUpdateTrackings(
        @Valid @RequestBody BulkTrackingRequest request
    ) {
        trackingService.bulkUpdateTrackings(request.getTrackingIds(), request.getUpdates());
        return ResponseEntity.ok(Map.of(
            "message", "Trackings updated successfully",
            "count", request.getTrackingIds().size()
        ));
    }

    @DeleteMapping("/bulk/delete")
    @HasPermission(resource = "track_container", action = "delete")
    @Auditable(
        value = AuditActionType.BULK_DELETE,
        resourceType = AuditResourceType.TRACK_CONTAINER,
        criticality = AuditCriticality.CRITICAL,
        entityType = "TrackingContainer",
        messageTemplate = "User {user} performed bulk delete on {details} trackings",
        detailsParams = {"#trackingIds.size()"}
    )
    @Operation(
        summary = "Bulk delete trackings",
        description = "Delete multiple trackings at once"
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Trackings deleted successfully")
    })
    public ResponseEntity<Map<String, Object>> bulkDeleteTrackings(
        @Parameter(description = "List of tracking IDs", required = true) 
        @RequestParam List<UUID> trackingIds
    ) {
        trackingService.bulkDeleteTrackings(trackingIds);
        return ResponseEntity.ok(Map.of(
            "message", "Trackings deleted successfully",
            "count", trackingIds.size()
        ));
    }

    // ============================================
    // ALERT OPERATIONS - WITH AUDIT
    // ============================================

    @PostMapping("/alerts/{alertId}/resolve")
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
        @ApiResponse(responseCode = "200", description = "Alert resolved successfully")
    })
    public ResponseEntity<Void> resolveAlert(
        @Parameter(description = "Alert ID", required = true) 
        @PathVariable UUID alertId
    ) {
        trackingService.resolveAlert(alertId);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/alerts/{alertId}/mark-read")
    @HasPermission(resource = "track_container", action = "view")
    @Operation(
        summary = "Mark alert as read",
        description = "Mark an alert as read for current user"
    )
    @ApiResponses({
        @ApiResponse(responseCode = "200", description = "Alert marked as read successfully")
    })
    public ResponseEntity<Void> markAlertAsRead(
        @Parameter(description = "Alert ID", required = true) 
        @PathVariable UUID alertId
    ) {
        trackingService.markAlertAsRead(alertId);
        return ResponseEntity.ok().build();
    }
}
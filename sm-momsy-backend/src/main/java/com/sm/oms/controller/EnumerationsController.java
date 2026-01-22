// src/main/java/com/sm/oms/controller/EnumerationsController.java
package com.sm.oms.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.sm.oms.domain.entity.enums.*;
import com.sm.oms.dto.response.LocationResponse;
import com.sm.oms.dto.response.PortResponse;
import com.sm.oms.service.EnumerationsService;
import com.sm.oms.service.PortService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;

@Slf4j
@RestController
@RequestMapping("/api/v1/enumerations")
@RequiredArgsConstructor
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Enumerations", description = "Master data and enumerations for frontend")
public class EnumerationsController {

    private final EnumerationsService enumerationsService;
    private final PortService portService;

    @GetMapping
    @Operation(
        summary = "Get all enumerations",
        description = "Retrieve all enumerations and master data in a single call"
    )
    public ResponseEntity<Map<String, Object>> getAllEnumerations() {
        log.debug("Fetching all enumerations");
        Map<String, Object> enumerations = enumerationsService.getAllEnumerations();
        return ResponseEntity.ok(enumerations);
    }

    @GetMapping("/ports")
    @Operation(
        summary = "Get all ports",
        description = "Retrieve all ports and master data in a single call"
    )
    public ResponseEntity<List<PortResponse>> getAllPorts() {
        log.debug("Fetching all ports");
        List<PortResponse> ports = portService.getAllPorts();
        return ResponseEntity.ok(ports);
    }

    // ============================================
    // USER ENUMS
    // ============================================

    @GetMapping("/user-roles")
    @Operation(
        summary = "Get user roles",
        description = "Retrieve all available user roles"
    )
    public ResponseEntity<List<EnumResponse<UserRole>>> getUserRoles() {
        log.debug("Fetching user roles");
        List<EnumResponse<UserRole>> roles = enumerationsService.getUserRoles();
        return ResponseEntity.ok(roles);
    }

    @GetMapping("/user-statuses")
    @Operation(
        summary = "Get user statuses",
        description = "Retrieve all available user statuses"
    )
    public ResponseEntity<List<EnumResponse<UserStatus>>> getUserStatuses() {
        log.debug("Fetching user statuses");
        List<EnumResponse<UserStatus>> statuses = enumerationsService.getUserStatuses();
        return ResponseEntity.ok(statuses);
    }

    @GetMapping("/languages")
    @Operation(
        summary = "Get languages",
        description = "Retrieve all available interface languages"
    )
    public ResponseEntity<List<EnumResponse<Language>>> getLanguages() {
        log.debug("Fetching languages");
        List<EnumResponse<Language>> languages = enumerationsService.getLanguages();
        return ResponseEntity.ok(languages);
    }

    // ============================================
    // AUDIT ENUMS
    // ============================================

    @GetMapping("/audit-action-types")
    @Operation(
        summary = "Get audit action types",
        description = "Retrieve all available audit action types"
    )
    public ResponseEntity<List<EnumResponse<AuditActionType>>> getAuditActionTypes() {
        log.debug("Fetching audit action types");
        List<EnumResponse<AuditActionType>> actionTypes = enumerationsService.getAuditActionTypes();
        return ResponseEntity.ok(actionTypes);
    }

    @GetMapping("/audit-criticalities")
    @Operation(
        summary = "Get audit criticality levels",
        description = "Retrieve all available audit criticality levels"
    )
    public ResponseEntity<List<EnumResponse<AuditCriticality>>> getAuditCriticalities() {
        log.debug("Fetching audit criticality levels");
        List<EnumResponse<AuditCriticality>> criticalities = enumerationsService.getAuditCriticalities();
        return ResponseEntity.ok(criticalities);
    }

    @GetMapping("/audit-resource-types")
    @Operation(
        summary = "Get audit resource types",
        description = "Retrieve all available audit resource types"
    )
    public ResponseEntity<List<EnumResponse<AuditResourceType>>> getAuditResourceTypes() {
        log.debug("Fetching audit resource types");
        List<EnumResponse<AuditResourceType>> resourceTypes = enumerationsService.getAuditResourceTypes();
        return ResponseEntity.ok(resourceTypes);
    }

    // ============================================
    // TRACKING ENUMS
    // ============================================

    @GetMapping("/lifecycle-states")
    @Operation(
        summary = "Get lifecycle states",
        description = "Retrieve all available lifecycle states for tracking"
    )
    public ResponseEntity<List<EnumResponse<LifecycleState>>> getLifecycleStates() {
        log.debug("Fetching lifecycle states");
        List<EnumResponse<LifecycleState>> states = enumerationsService.getLifecycleStates();
        return ResponseEntity.ok(states);
    }

    @GetMapping("/system-states")
    @Operation(
        summary = "Get system states",
        description = "Retrieve all available system states for tracking"
    )
    public ResponseEntity<List<EnumResponse<SystemState>>> getSystemStates() {
        log.debug("Fetching system states");
        List<EnumResponse<SystemState>> states = enumerationsService.getSystemStates();
        return ResponseEntity.ok(states);
    }

    @GetMapping("/exception-states")
    @Operation(
        summary = "Get exception states",
        description = "Retrieve all available exception states"
    )
    public ResponseEntity<List<EnumResponse<ExceptionState>>> getExceptionStates() {
        log.debug("Fetching exception states");
        List<EnumResponse<ExceptionState>> states = enumerationsService.getExceptionStates();
        return ResponseEntity.ok(states);
    }

    @GetMapping("/event-types")
    @Operation(
        summary = "Get event types",
        description = "Retrieve all available event types"
    )
    public ResponseEntity<List<EnumResponse<EventType>>> getEventTypes() {
        log.debug("Fetching event types");
        List<EnumResponse<EventType>> types = enumerationsService.getEventTypes();
        return ResponseEntity.ok(types);
    }

    @GetMapping("/alert-types")
    @Operation(
        summary = "Get alert types",
        description = "Retrieve all available alert types"
    )
    public ResponseEntity<List<EnumResponse<AlertType>>> getAlertTypes() {
        log.debug("Fetching alert types");
        List<EnumResponse<AlertType>> types = enumerationsService.getAlertTypes();
        return ResponseEntity.ok(types);
    }

    @GetMapping("/alert-severities")
    @Operation(
        summary = "Get alert severities",
        description = "Retrieve all available alert severity levels"
    )
    public ResponseEntity<List<EnumResponse<AlertSeverity>>> getAlertSeverities() {
        log.debug("Fetching alert severities");
        List<EnumResponse<AlertSeverity>> severities = enumerationsService.getAlertSeverities();
        return ResponseEntity.ok(severities);
    }

    @GetMapping("/tracking-number-types")
    @Operation(
        summary = "Get tracking number types",
        description = "Retrieve all available tracking number types"
    )
    public ResponseEntity<List<EnumResponse<TrackingNumberType>>> getTrackingNumberTypes() {
        log.debug("Fetching tracking number types");
        List<EnumResponse<TrackingNumberType>> types = enumerationsService.getTrackingNumberTypes();
        return ResponseEntity.ok(types);
    }

    // ============================================
    // LOCATIONS & PERMISSIONS
    // ============================================

    @GetMapping("/locations")
    @Operation(
        summary = "Get all locations",
        description = "Retrieve all available locations"
    )
    public ResponseEntity<List<LocationResponse>> getLocations() {
        log.debug("Fetching all locations");
        List<LocationResponse> locations = enumerationsService.getAllLocations();
        return ResponseEntity.ok(locations);
    }

    @GetMapping("/locations/active")
    @Operation(
        summary = "Get active locations",
        description = "Retrieve only active locations"
    )
    public ResponseEntity<List<LocationResponse>> getActiveLocations() {
        log.debug("Fetching active locations");
        List<LocationResponse> locations = enumerationsService.getActiveLocations();
        return ResponseEntity.ok(locations);
    }

    @GetMapping("/permissions/resources")
    @Operation(
        summary = "Get permission resources",
        description = "Retrieve all available permission resources and actions"
    )
    public ResponseEntity<Map<String, List<String>>> getPermissionResources() {
        log.debug("Fetching permission resources");
        Map<String, List<String>> resources = enumerationsService.getPermissionResources();
        return ResponseEntity.ok(resources);
    }

    @GetMapping("/default-permissions")
    @Operation(
        summary = "Get default permissions by role",
        description = "Retrieve default permissions structure for each role"
    )
    public ResponseEntity<Map<String, Map<String, Map<String, Boolean>>>> getDefaultPermissions() {
        log.debug("Fetching default permissions");
        Map<String, Map<String, Map<String, Boolean>>> permissions = enumerationsService.getDefaultPermissions();
        return ResponseEntity.ok(permissions);
    }

    // ============================================
    // INNER CLASS FOR ENUM RESPONSES
    // ============================================

    public static class EnumResponse<T extends Enum<T>> {
        private final String value;
        private final String label;
        private final String description;

        public EnumResponse(T enumValue, String label, String description) {
            this.value = enumValue.name();
            this.label = label;
            this.description = description;
        }

        public String getValue() {
            return value;
        }

        public String getLabel() {
            return label;
        }

        public String getDescription() {
            return description;
        }
    }
}
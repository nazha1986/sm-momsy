// src/main/java/com/sm/oms/service/EnumerationsService.java
package com.sm.oms.service;

import com.sm.oms.controller.EnumerationsController.EnumResponse;
import com.sm.oms.domain.entity.enums.*;
import com.sm.oms.dto.response.LocationResponse;

import java.util.List;
import java.util.Map;

public interface EnumerationsService {

    /**
     * Get all enumerations in a single call
     */
    Map<String, Object> getAllEnumerations();

    // ============================================
    // USER ENUMS
    // ============================================

    List<EnumResponse<UserRole>> getUserRoles();

    List<EnumResponse<UserStatus>> getUserStatuses();

    List<EnumResponse<Language>> getLanguages();

    // ============================================
    // AUDIT ENUMS
    // ============================================

    List<EnumResponse<AuditActionType>> getAuditActionTypes();

    List<EnumResponse<AuditCriticality>> getAuditCriticalities();

    List<EnumResponse<AuditResourceType>> getAuditResourceTypes();

    // ============================================
    // TRACKING ENUMS
    // ============================================

    List<EnumResponse<LifecycleState>> getLifecycleStates();

    List<EnumResponse<SystemState>> getSystemStates();

    List<EnumResponse<ExceptionState>> getExceptionStates();

    List<EnumResponse<EventType>> getEventTypes();

    List<EnumResponse<AlertType>> getAlertTypes();

    List<EnumResponse<AlertSeverity>> getAlertSeverities();

    List<EnumResponse<TrackingNumberType>> getTrackingNumberTypes();

    // ============================================
    // LOCATIONS & PERMISSIONS
    // ============================================

    List<LocationResponse> getAllLocations();

    List<LocationResponse> getActiveLocations();

    Map<String, List<String>> getPermissionResources();

    Map<String, Map<String, Map<String, Boolean>>> getDefaultPermissions();
}
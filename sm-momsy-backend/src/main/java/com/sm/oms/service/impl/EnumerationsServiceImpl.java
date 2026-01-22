// src/main/java/com/sm/oms/service/impl/EnumerationsServiceImpl.java
package com.sm.oms.service.impl;

import com.sm.oms.controller.EnumerationsController.EnumResponse;
import com.sm.oms.domain.entity.Location;
import com.sm.oms.domain.entity.enums.*;
import com.sm.oms.domain.repository.LocationRepository;
import com.sm.oms.dto.mapper.LocationMapper;
import com.sm.oms.dto.response.LocationResponse;
import com.sm.oms.service.EnumerationsService;
import com.sm.oms.util.Constants;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

@Slf4j
@Service
@RequiredArgsConstructor
public class EnumerationsServiceImpl implements EnumerationsService {

    private final LocationRepository locationRepository;
    private final LocationMapper locationMapper;

    @Override
    @Cacheable(value = Constants.CACHE_ENUMERATIONS)
    public Map<String, Object> getAllEnumerations() {
        log.debug("Building complete enumerations map");
        Map<String, Object> enumerations = new LinkedHashMap<>();

        // User enums
        enumerations.put("userRoles", getUserRoles());
        enumerations.put("userStatuses", getUserStatuses());
        enumerations.put("languages", getLanguages());

        // Audit enums
        enumerations.put("auditActionTypes", getAuditActionTypes());
        enumerations.put("auditCriticalities", getAuditCriticalities());
        enumerations.put("auditResourceTypes", getAuditResourceTypes());

        // Tracking enums
        enumerations.put("lifecycleStates", getLifecycleStates());
        enumerations.put("systemStates", getSystemStates());
        enumerations.put("exceptionStates", getExceptionStates());
        enumerations.put("eventTypes", getEventTypes());
        enumerations.put("alertTypes", getAlertTypes());
        enumerations.put("alertSeverities", getAlertSeverities());
        enumerations.put("trackingNumberTypes", getTrackingNumberTypes());

        // Master data
        enumerations.put("locations", getActiveLocations());
        enumerations.put("permissionResources", getPermissionResources());
        enumerations.put("defaultPermissions", getDefaultPermissions());

        return enumerations;
    }

    // ============================================
    // USER ENUMS
    // ============================================

    @Override
    public List<EnumResponse<UserRole>> getUserRoles() {
        return Arrays.asList(
            new EnumResponse<>(UserRole.ADMIN, "Administrator", "Full system access with all permissions"),
            new EnumResponse<>(UserRole.OPERATOR, "Operator", "Standard user with operational permissions"),
            new EnumResponse<>(UserRole.VIEWER, "Viewer", "Read-only access to the system")
        );
    }

    @Override
    public List<EnumResponse<UserStatus>> getUserStatuses() {
        return Arrays.asList(
            new EnumResponse<>(UserStatus.ACTIVE, "Active", "User is active and can access the system"),
            new EnumResponse<>(UserStatus.DISABLED, "Disabled", "User is disabled and cannot access the system")
        );
    }

    @Override
    public List<EnumResponse<Language>> getLanguages() {
        return Arrays.asList(
            new EnumResponse<>(Language.IT, "Italiano", "Italian language"),
            new EnumResponse<>(Language.EN, "English", "English language")
        );
    }

    // ============================================
    // AUDIT ENUMS
    // ============================================

    @Override
    public List<EnumResponse<AuditActionType>> getAuditActionTypes() {
        return Arrays.asList(
            // CRUD Operations
            new EnumResponse<>(AuditActionType.CREATE, "Create", "Entity created"),
            new EnumResponse<>(AuditActionType.READ, "Read", "Entity viewed"),
            new EnumResponse<>(AuditActionType.UPDATE, "Update", "Entity updated"),
            new EnumResponse<>(AuditActionType.DELETE, "Delete", "Entity deleted"),
            
            // Authentication
            new EnumResponse<>(AuditActionType.LOGIN, "Login", "User logged in"),
            new EnumResponse<>(AuditActionType.LOGOUT, "Logout", "User logged out"),
            new EnumResponse<>(AuditActionType.LOGIN_FAILED, "Login Failed", "Failed login attempt"),
            
            // Security
            new EnumResponse<>(AuditActionType.PASSWORD_RESET, "Password Reset", "Password reset requested"),
            new EnumResponse<>(AuditActionType.PASSWORD_CHANGE, "Password Change", "Password changed"),
            new EnumResponse<>(AuditActionType.ACCOUNT_LOCKED, "Account Locked", "Account locked"),
            new EnumResponse<>(AuditActionType.ACCOUNT_UNLOCKED, "Account Unlocked", "Account unlocked"),
            
            // Status Changes
            new EnumResponse<>(AuditActionType.STATUS_CHANGE, "Status Change", "Entity status changed"),
            new EnumResponse<>(AuditActionType.ROLE_CHANGE, "Role Change", "User role changed"),
            new EnumResponse<>(AuditActionType.PERMISSION_CHANGE, "Permission Change", "User permissions changed"),
            
            // Bulk Operations
            new EnumResponse<>(AuditActionType.BULK_UPDATE, "Bulk Update", "Multiple entities updated"),
            new EnumResponse<>(AuditActionType.BULK_DELETE, "Bulk Delete", "Multiple entities deleted"),
            
            // Tracking Specific
            new EnumResponse<>(AuditActionType.TRACKING_PAUSE, "Tracking Pause", "Tracking paused"),
            new EnumResponse<>(AuditActionType.TRACKING_RESUME, "Tracking Resume", "Tracking resumed"),
            new EnumResponse<>(AuditActionType.TRACKING_COMPLETE, "Tracking Complete", "Tracking completed"),
            new EnumResponse<>(AuditActionType.ALERT_RESOLVE, "Alert Resolve", "Alert resolved"),
            new EnumResponse<>(AuditActionType.MANUAL_REFRESH, "Manual Refresh", "Manual refresh triggered")
        );
    }

    @Override
    public List<EnumResponse<AuditCriticality>> getAuditCriticalities() {
        return Arrays.asList(
            new EnumResponse<>(AuditCriticality.LOW, "Low", "Informational events"),
            new EnumResponse<>(AuditCriticality.MEDIUM, "Medium", "Normal operations"),
            new EnumResponse<>(AuditCriticality.HIGH, "High", "Important changes"),
            new EnumResponse<>(AuditCriticality.CRITICAL, "Critical", "Security-sensitive or critical operations")
        );
    }

    @Override
    public List<EnumResponse<AuditResourceType>> getAuditResourceTypes() {
        return Arrays.asList(
            new EnumResponse<>(AuditResourceType.USERS, "Users", "User management"),
            new EnumResponse<>(AuditResourceType.TRACK_CONTAINER, "Track Container", "Container tracking"),
            new EnumResponse<>(AuditResourceType.ORDERS, "Orders", "Order management"),
            new EnumResponse<>(AuditResourceType.CLIENTS, "Clients", "Client management"),
            new EnumResponse<>(AuditResourceType.PRODUCTS, "Products", "Product management"),
            new EnumResponse<>(AuditResourceType.BILLS, "Bills", "Billing management"),
            new EnumResponse<>(AuditResourceType.DASHBOARD, "Dashboard", "Dashboard access"),
            new EnumResponse<>(AuditResourceType.PROFILE, "Profile", "User profile"),
            new EnumResponse<>(AuditResourceType.ALERTS, "Alerts", "Alert management"),
            new EnumResponse<>(AuditResourceType.SETTINGS, "Settings", "System settings")
        );
    }

    // ============================================
    // TRACKING ENUMS
    // ============================================

    @Override
    public List<EnumResponse<LifecycleState>> getLifecycleStates() {
        return Arrays.asList(
            new EnumResponse<>(LifecycleState.CREATED, "Created", "Initial creation"),
            new EnumResponse<>(LifecycleState.PENDING_DATA, "Pending Data", "Waiting for carrier data"),
            new EnumResponse<>(LifecycleState.CARRIER_UNAVAILABLE, "Carrier Unavailable", "Carrier API unavailable"),
            new EnumResponse<>(LifecycleState.BOOKING_CONFIRMED, "Booking Confirmed", "Booking confirmed by carrier"),
            new EnumResponse<>(LifecycleState.LOADED, "Loaded", "Loaded on vessel"),
            new EnumResponse<>(LifecycleState.DEPARTED, "Departed", "Departed from origin port"),
            new EnumResponse<>(LifecycleState.IN_TRANSIT, "In Transit", "In transit"),
            new EnumResponse<>(LifecycleState.ARRIVED_AT_PORT, "Arrived at Port", "Arrived at destination port"),
            new EnumResponse<>(LifecycleState.CUSTOMS_CLEARANCE, "Customs Clearance", "In customs clearance"),
            new EnumResponse<>(LifecycleState.OUT_FOR_DELIVERY, "Out for Delivery", "Out for delivery"),
            new EnumResponse<>(LifecycleState.DELIVERED, "Delivered", "Delivered"),
            new EnumResponse<>(LifecycleState.CANCELLED, "Cancelled", "Cancelled"),
            new EnumResponse<>(LifecycleState.LOST, "Lost", "Lost")
        );
    }

    @Override
    public List<EnumResponse<SystemState>> getSystemStates() {
        return Arrays.asList(
            new EnumResponse<>(SystemState.TRACKING_ACTIVE, "Tracking Active", "Active tracking with automatic polling"),
            new EnumResponse<>(SystemState.TRACKING_PAUSED, "Tracking Paused", "Tracking paused"),
            new EnumResponse<>(SystemState.NO_DATA_AVAILABLE, "No Data Available", "No data available from carrier"),
            new EnumResponse<>(SystemState.MANUAL_UPDATE, "Manual Update", "Manual update mode"),
            new EnumResponse<>(SystemState.TRACKING_COMPLETED, "Tracking Completed", "Tracking completed")
        );
    }

    @Override
    public List<EnumResponse<ExceptionState>> getExceptionStates() {
        return Arrays.asList(
            new EnumResponse<>(ExceptionState.DELAYED, "Delayed", "Minor delay"),
            new EnumResponse<>(ExceptionState.SEVERE_DELAY, "Severe Delay", "Severe delay"),
            new EnumResponse<>(ExceptionState.REROUTED, "Rerouted", "Rerouted"),
            new EnumResponse<>(ExceptionState.HELD_AT_CUSTOMS, "Held at Customs", "Held at customs"),
            new EnumResponse<>(ExceptionState.DAMAGED, "Damaged", "Damaged"),
            new EnumResponse<>(ExceptionState.WEATHER_DELAY, "Weather Delay", "Weather delay"),
            new EnumResponse<>(ExceptionState.PORT_CONGESTION, "Port Congestion", "Port congestion"),
            new EnumResponse<>(ExceptionState.ROLLOVER, "Rollover", "Rollover to next vessel"),
            new EnumResponse<>(ExceptionState.UNKNOWN_ISSUE, "Unknown Issue", "Unknown issue")
        );
    }

    @Override
    public List<EnumResponse<EventType>> getEventTypes() {
        return Arrays.asList(
            new EnumResponse<>(EventType.LOADED, "Loaded", "Container loaded"),
            new EnumResponse<>(EventType.DEPARTED, "Departed", "Container departed"),
            new EnumResponse<>(EventType.IN_TRANSIT, "In Transit", "In transit"),
            new EnumResponse<>(EventType.ARRIVED_PORT, "Arrived at Port", "Arrived at port"),
            new EnumResponse<>(EventType.IN_CUSTOMS, "In Customs", "In customs"),
            new EnumResponse<>(EventType.CUSTOMS_RELEASED, "Customs Released", "Customs released"),
            new EnumResponse<>(EventType.OUT_FOR_DELIVERY, "Out for Delivery", "Out for delivery"),
            new EnumResponse<>(EventType.DELIVERED, "Delivered", "Delivered"),
            new EnumResponse<>(EventType.DELAYED, "Delayed", "Delayed"),
            new EnumResponse<>(EventType.ON_HOLD, "On Hold", "On hold"),
            new EnumResponse<>(EventType.RETURNED, "Returned", "Returned"),
            new EnumResponse<>(EventType.UNKNOWN, "Unknown", "Unknown event")
        );
    }

    @Override
    public List<EnumResponse<AlertType>> getAlertTypes() {
        return Arrays.asList(
            new EnumResponse<>(AlertType.DELAY, "Delay", "Delay detected"),
            new EnumResponse<>(AlertType.ETA_CHANGE, "ETA Change", "ETA changed"),
            new EnumResponse<>(AlertType.CUSTOMS_ISSUE, "Customs Issue", "Customs issue"),
            new EnumResponse<>(AlertType.DOCUMENTATION, "Documentation", "Documentation issue"),
            new EnumResponse<>(AlertType.EXPIRING_SOON, "Expiring Soon", "Tracking expiring soon"),
            new EnumResponse<>(AlertType.NO_UPDATE, "No Update", "No updates received"),
            new EnumResponse<>(AlertType.CARRIER_ERROR, "Carrier Error", "Carrier API error"),
            new EnumResponse<>(AlertType.ARRIVAL_IMMINENT, "Arrival Imminent", "Arrival imminent"),
            new EnumResponse<>(AlertType.PORT_CONGESTION, "Port Congestion", "Port congestion detected"),
            new EnumResponse<>(AlertType.ROLLOVER, "Rollover", "Container rolled over to next vessel"),
            new EnumResponse<>(AlertType.WEATHER_DELAY, "Weather Delay", "Weather-related delay"),
            new EnumResponse<>(AlertType.OTHER, "Other", "Other issue")
        );
    }

    @Override
    public List<EnumResponse<AlertSeverity>> getAlertSeverities() {
        return Arrays.asList(
            new EnumResponse<>(AlertSeverity.INFO, "Info", "Informational"),
            new EnumResponse<>(AlertSeverity.WARNING, "Warning", "Warning"),
            new EnumResponse<>(AlertSeverity.ERROR, "Error", "Error"),
            new EnumResponse<>(AlertSeverity.CRITICAL, "Critical", "Critical")
        );
    }

    @Override
    public List<EnumResponse<TrackingNumberType>> getTrackingNumberTypes() {
        return Arrays.asList(
            new EnumResponse<>(TrackingNumberType.EQUIPMENT_REFERENCE, "Equipment Reference", "Container Number (e.g., MSCU1234567)"),
            new EnumResponse<>(TrackingNumberType.CARRIER_BOOKING_REFERENCE, "Carrier Booking Reference", "Booking Reference (e.g., MEDUGE123456)"),
            new EnumResponse<>(TrackingNumberType.TRANSPORT_DOCUMENT_REFERENCE, "Transport Document Reference", "Bill of Lading (e.g., MEDU12345678)"),
            new EnumResponse<>(TrackingNumberType.UNKNOWN, "Unknown", "Unknown/Auto-detect")
        );
    }

    // ============================================
    // LOCATIONS & PERMISSIONS
    // ============================================

    @Override
    @Transactional(readOnly = true)
    @Cacheable(value = Constants.CACHE_LOCATIONS)
    public List<LocationResponse> getAllLocations() {
        log.debug("Fetching all locations");
        List<Location> locations = locationRepository.findAll();
        return locationMapper.toResponseList(locations);
    }

    @Override
    @Transactional(readOnly = true)
    @Cacheable(value = Constants.CACHE_LOCATIONS_ACTIVE)
    public List<LocationResponse> getActiveLocations() {
        log.debug("Fetching active locations");
        List<Location> locations = locationRepository.findAllActive();
        return locationMapper.toResponseList(locations);
    }

    @Override
    public Map<String, List<String>> getPermissionResources() {
        Map<String, List<String>> resources = new LinkedHashMap<>();
        List<String> actions = Arrays.asList(
            Constants.PERMISSION_VIEW,
            Constants.PERMISSION_CREATE,
            Constants.PERMISSION_EDIT,
            Constants.PERMISSION_DELETE
        );

        resources.put("users", actions);
        resources.put("orders", actions);
        resources.put("track_container", actions);
        resources.put("dashboard", actions);
        resources.put("clients", actions);
        resources.put("products", actions);
        resources.put("profile", actions);
        resources.put("bills", actions);
        resources.put("audit", Collections.singletonList(Constants.PERMISSION_VIEW)); // Audit is view-only

        return resources;
    }

    @Override
    public Map<String, Map<String, Map<String, Boolean>>> getDefaultPermissions() {
        Map<String, Map<String, Map<String, Boolean>>> permissions = new LinkedHashMap<>();
        permissions.put(UserRole.ADMIN.name(), getAdminPermissions());
        permissions.put(UserRole.OPERATOR.name(), getOperatorPermissions());
        permissions.put(UserRole.VIEWER.name(), getViewerPermissions());
        return permissions;
    }

    private Map<String, Map<String, Boolean>> getAdminPermissions() {
        Map<String, Map<String, Boolean>> permissions = new LinkedHashMap<>();
        permissions.put("users", createPermissionMap(true, true, true, true));
        permissions.put("orders", createPermissionMap(true, true, true, true));
        permissions.put("track_container", createPermissionMap(true, true, true, true));
        permissions.put("dashboard", createPermissionMap(true, true, true, true));
        permissions.put("clients", createPermissionMap(true, true, true, true));
        permissions.put("products", createPermissionMap(true, true, true, true));
        permissions.put("profile", createPermissionMap(true, true, true, true));
        permissions.put("bills", createPermissionMap(true, true, true, true));
        permissions.put("audit", createPermissionMap(true, false, false, false)); // Audit è view-only
        return permissions;
    }

    private Map<String, Map<String, Boolean>> getOperatorPermissions() {
        Map<String, Map<String, Boolean>> permissions = new LinkedHashMap<>();
        permissions.put("users", createPermissionMap(false, false, false, false));
        permissions.put("orders", createPermissionMap(true, true, true, false));
        permissions.put("track_container", createPermissionMap(true, true, true, false));
        permissions.put("dashboard", createPermissionMap(true, true, true, false));
        permissions.put("clients", createPermissionMap(true, true, true, false));
        permissions.put("products", createPermissionMap(true, false, true, false));
        permissions.put("profile", createPermissionMap(true, true, true, false));
        permissions.put("bills", createPermissionMap(true, true, true, false));
        permissions.put("audit", createPermissionMap(false, false, false, false)); // Operator non vede audit
        return permissions;
    }

    private Map<String, Map<String, Boolean>> getViewerPermissions() {
        Map<String, Map<String, Boolean>> permissions = new LinkedHashMap<>();
        permissions.put("users", createPermissionMap(false, false, false, false));
        permissions.put("orders", createPermissionMap(true, false, false, false));
        permissions.put("track_container", createPermissionMap(true, false, false, false));
        permissions.put("dashboard", createPermissionMap(true, false, false, false));
        permissions.put("clients", createPermissionMap(true, false, false, false));
        permissions.put("products", createPermissionMap(true, false, false, false));
        permissions.put("profile", createPermissionMap(true, false, false, false));
        permissions.put("bills", createPermissionMap(true, false, false, false));
        permissions.put("audit", createPermissionMap(false, false, false, false)); // Viewer non vede audit
        return permissions;
    }

    private Map<String, Boolean> createPermissionMap(boolean view, boolean create, boolean edit, boolean delete) {
        Map<String, Boolean> permissionMap = new LinkedHashMap<>();
        permissionMap.put(Constants.PERMISSION_VIEW, view);
        permissionMap.put(Constants.PERMISSION_CREATE, create);
        permissionMap.put(Constants.PERMISSION_EDIT, edit);
        permissionMap.put(Constants.PERMISSION_DELETE, delete);
        return permissionMap;
    }
}
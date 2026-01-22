package com.sm.oms.domain.entity.enums;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Audit action types")
public enum AuditActionType {
    // CRUD Operations
    @Schema(description = "Create entity") 
    CREATE,
    
    @Schema(description = "Read/View entity") 
    READ,
    
    @Schema(description = "Update entity") 
    UPDATE,
    
    @Schema(description = "Delete entity") 
    DELETE,
    
    // Authentication
    @Schema(description = "User login") 
    LOGIN,
    
    @Schema(description = "User logout") 
    LOGOUT,
    
    @Schema(description = "Failed login attempt") 
    LOGIN_FAILED,
    
    // Security
    @Schema(description = "Password reset") 
    PASSWORD_RESET,
    
    @Schema(description = "Password change") 
    PASSWORD_CHANGE,
    
    @Schema(description = "Account locked") 
    ACCOUNT_LOCKED,
    
    @Schema(description = "Account unlocked") 
    ACCOUNT_UNLOCKED,
    
    // Status Changes
    @Schema(description = "Status change") 
    STATUS_CHANGE,
    
    @Schema(description = "Role change") 
    ROLE_CHANGE,
    
    @Schema(description = "Permission change") 
    PERMISSION_CHANGE,
    
    // Bulk Operations
    @Schema(description = "Bulk update") 
    BULK_UPDATE,
    
    @Schema(description = "Bulk delete") 
    BULK_DELETE,
    
    // Tracking Specific
    @Schema(description = "Tracking paused") 
    TRACKING_PAUSE,
    
    @Schema(description = "Tracking resumed") 
    TRACKING_RESUME,
    
    @Schema(description = "Tracking completed") 
    TRACKING_COMPLETE,
    
    @Schema(description = "Alert resolved") 
    ALERT_RESOLVE,
    
    @Schema(description = "Manual refresh") 
    MANUAL_REFRESH
}
package com.sm.oms.domain.entity.enums;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Resource types for audit and permissions")
public enum AuditResourceType {
    @Schema(description = "User management")
    USERS("users"),
    
    @Schema(description = "Container tracking")
    TRACK_CONTAINER("track_container"),
    
    @Schema(description = "Orders")
    ORDERS("orders"),
    
    @Schema(description = "Clients")
    CLIENTS("clients"),
    
    @Schema(description = "Products")
    PRODUCTS("products"),
    
    @Schema(description = "Bills")
    BILLS("bills"),
    
    @Schema(description = "Dashboard")
    DASHBOARD("dashboard"),
    
    @Schema(description = "User profile")
    PROFILE("profile"),
    
    @Schema(description = "Tracking alerts")
    ALERTS("alerts"),
    
    @Schema(description = "System settings")
    SETTINGS("settings");
    
    private final String code;
    
    AuditResourceType(String code) {
        this.code = code;
    }
    
    public String getCode() {
        return code;
    }
    
    public static AuditResourceType fromCode(String code) {
        for (AuditResourceType type : values()) {
            if (type.code.equals(code)) {
                return type;
            }
        }
        return null;
    }
}
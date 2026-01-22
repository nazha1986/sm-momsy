package com.sm.oms.domain.entity.enums;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Audit criticality levels")
public enum AuditCriticality {
    @Schema(description = "Low priority - informational") 
    LOW,
    
    @Schema(description = "Medium priority - normal operations") 
    MEDIUM,
    
    @Schema(description = "High priority - important changes") 
    HIGH,
    
    @Schema(description = "Critical - security or major changes") 
    CRITICAL
}
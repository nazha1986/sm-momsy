// src/main/java/com/sm/oms/domain/entity/enums/UserRole.java
package com.sm.oms.domain.entity.enums;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "User role within the system")
public enum UserRole {
    @Schema(description = "Administrator with full access")
    ADMIN,
    
    @Schema(description = "Operator with limited permissions")
    OPERATOR,
    
    @Schema(description = "Viewer with read-only access")
    VIEWER
}
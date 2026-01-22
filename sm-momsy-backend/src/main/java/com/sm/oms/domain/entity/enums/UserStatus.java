// src/main/java/com/sm/oms/domain/entity/enums/UserStatus.java
package com.sm.oms.domain.entity.enums;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "User status")
public enum UserStatus {
    @Schema(description = "User active")
    ACTIVE,
    
    @Schema(description = "User disabled")
    DISABLED
}
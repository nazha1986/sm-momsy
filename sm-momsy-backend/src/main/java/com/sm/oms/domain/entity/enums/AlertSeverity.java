// src/main/java/com/sm/oms/domain/entity/enums/AlertSeverity.java
package com.sm.oms.domain.entity.enums;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Alert severity level")
public enum AlertSeverity {
    @Schema(description = "Informational")
    INFO,
    @Schema(description = "Warning")
    WARNING,
    @Schema(description = "Error")
    ERROR,
    @Schema(description = "Critical")
    CRITICAL
}

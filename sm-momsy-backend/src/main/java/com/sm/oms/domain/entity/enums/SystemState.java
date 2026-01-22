// src/main/java/com/sm/oms/domain/entity/enums/SystemState.java
package com.sm.oms.domain.entity.enums;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "System tracking state")
public enum SystemState {
    @Schema(description = "Active tracking with automatic polling")
    TRACKING_ACTIVE,
    @Schema(description = "Tracking paused")
    TRACKING_PAUSED,
    @Schema(description = "No data available from carrier")
    NO_DATA_AVAILABLE,
    @Schema(description = "Manual update mode")
    MANUAL_UPDATE,
    @Schema(description = "Tracking completed")
    TRACKING_COMPLETED
}

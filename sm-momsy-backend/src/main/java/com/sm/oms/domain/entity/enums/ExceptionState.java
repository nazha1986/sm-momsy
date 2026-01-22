// src/main/java/com/sm/oms/domain/entity/enums/ExceptionState.java
package com.sm.oms.domain.entity.enums;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Exception state if problems occur")
public enum ExceptionState {
    @Schema(description = "Minor delay")
    DELAYED,
    @Schema(description = "Severe delay")
    SEVERE_DELAY,
    @Schema(description = "Rerouted")
    REROUTED,
    @Schema(description = "Held at customs")
    HELD_AT_CUSTOMS,
    @Schema(description = "Damaged")
    DAMAGED,
    @Schema(description = "Weather delay")
    WEATHER_DELAY,
    @Schema(description = "Port congestion")
    PORT_CONGESTION,
    @Schema(description = "Rollover to next vessel")
    ROLLOVER,
    @Schema(description = "Unknown issue")
    UNKNOWN_ISSUE
}

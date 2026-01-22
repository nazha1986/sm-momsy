// src/main/java/com/sm/oms/domain/entity/enums/EventType.java
package com.sm.oms.domain.entity.enums;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Type of tracking event")
public enum EventType {
	
    @Schema(description = "Container Loaded")
    LOADED,
    @Schema(description = "Container departed")
    DEPARTED,
    @Schema(description = "In transit")
    IN_TRANSIT,
    @Schema(description = "Arrived at port")
    ARRIVED_PORT,
    @Schema(description = "In customs")
    IN_CUSTOMS,
    @Schema(description = "Customs released")
    CUSTOMS_RELEASED,
    @Schema(description = "Out for delivery")
    OUT_FOR_DELIVERY,
    @Schema(description = "Delivered")
    DELIVERED,
    @Schema(description = "Delayed")
    DELAYED,
    @Schema(description = "On hold")
    ON_HOLD,
    @Schema(description = "Returned")
    RETURNED,
    @Schema(description = "Unknown event")
    UNKNOWN
}

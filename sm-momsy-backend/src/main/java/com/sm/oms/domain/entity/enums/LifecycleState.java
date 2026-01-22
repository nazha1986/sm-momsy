// src/main/java/com/sm/oms/domain/entity/enums/LifecycleState.java
package com.sm.oms.domain.entity.enums;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Lifecycle state of shipment")
public enum LifecycleState {
    @Schema(description = "Initial creation")
    CREATED,
    @Schema(description = "Waiting for carrier data")
    PENDING_DATA,
    @Schema(description = "Carrier API unavailable")
    CARRIER_UNAVAILABLE,
    @Schema(description = "Booking confirmed by carrier")
    BOOKING_CONFIRMED,
    @Schema(description = "Loaded on vessel")
    LOADED,
    @Schema(description = "Departed from origin port")
    DEPARTED,
    @Schema(description = "In transit")
    IN_TRANSIT,
    @Schema(description = "Arrived at destination port")
    ARRIVED_AT_PORT,
    @Schema(description = "In customs clearance")
    CUSTOMS_CLEARANCE,
    @Schema(description = "Out for delivery")
    OUT_FOR_DELIVERY,
    @Schema(description = "Delivered")
    DELIVERED,
    @Schema(description = "Cancelled")
    CANCELLED,
    @Schema(description = "Lost")
    LOST
}

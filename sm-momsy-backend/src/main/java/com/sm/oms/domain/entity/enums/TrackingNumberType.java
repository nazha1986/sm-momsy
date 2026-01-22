// TrackingNumberType.java
package com.sm.oms.domain.entity.enums;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Type of tracking identifier")
public enum TrackingNumberType {
    @Schema(description = "Equipment Reference (Container Number) - e.g., MSCU1234567")
    EQUIPMENT_REFERENCE,
    
    @Schema(description = "Carrier Booking Reference - e.g., MEDUGE123456")
    CARRIER_BOOKING_REFERENCE,
    
    @Schema(description = "Transport Document Reference (Bill of Lading) - e.g., MEDU12345678")
    TRANSPORT_DOCUMENT_REFERENCE,
    
    @Schema(description = "Unknown/Auto-detect")
    UNKNOWN
}
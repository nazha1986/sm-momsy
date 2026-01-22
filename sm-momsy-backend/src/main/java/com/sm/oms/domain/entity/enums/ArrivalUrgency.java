// src/main/java/com/sm/oms/domain/entity/enums/ArrivalUrgency.java
package com.sm.oms.domain.entity.enums;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Arrival urgency categorization")
public enum ArrivalUrgency {
    
    @Schema(description = "Arriving within 48 hours")
    IMMINENT,
    
    @Schema(description = "Arriving within 2-7 days")
    SOON,
    
    @Schema(description = "Arriving within 7-30 days")
    UPCOMING
}
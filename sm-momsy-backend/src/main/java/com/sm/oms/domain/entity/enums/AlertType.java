// src/main/java/com/sm/oms/domain/entity/enums/AlertType.java
package com.sm.oms.domain.entity.enums;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Type of alert")
public enum AlertType {
    @Schema(description = "Delay detected")
    DELAY,
    
    @Schema(description = "ETA changed")
    ETA_CHANGE,
    
    @Schema(description = "Customs issue")
    CUSTOMS_ISSUE,
    
    @Schema(description = "Documentation issue")
    DOCUMENTATION,
    
    @Schema(description = "Tracking expiring soon")
    EXPIRING_SOON,
    
    @Schema(description = "No updates received")
    NO_UPDATE,
    
    @Schema(description = "Carrier API error")
    CARRIER_ERROR,
    
    @Schema(description = "Arrival imminent")
    ARRIVAL_IMMINENT,
    
    @Schema(description = "Port congestion detected")
    PORT_CONGESTION,
    
    @Schema(description = "Container rolled over to next vessel")
    ROLLOVER,
    
    @Schema(description = "Weather-related delay")
    WEATHER_DELAY,
    
    @Schema(description = "Other issue")
    OTHER
}
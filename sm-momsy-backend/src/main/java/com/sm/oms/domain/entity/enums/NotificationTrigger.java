// src/main/java/com/sm/oms/domain/entity/enums/NotificationTrigger.java
package com.sm.oms.domain.entity.enums;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Notification trigger types")
public enum NotificationTrigger {
    @Schema(description = "All updates trigger notification")
    ALL_UPDATES,
    
    @Schema(description = "Status change trigger notification")
    STATUS_CHANGE,
    
    @Schema(description = "Delay detected trigger notification")
    DELAYS,
    
    @Schema(description = "ETA imminent trigger notification")
    ETA_IMMINENT,
    
    @Schema(description = "Alert created trigger notification")
    ALERT_CREATED
}
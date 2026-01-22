// src/main/java/com/sm/oms/domain/entity/enums/NotificationChannel.java
package com.sm.oms.domain.entity.enums;

import io.swagger.v3.oas.annotations.media.Schema;

@Schema(description = "Notification channel types")
public enum NotificationChannel {
    @Schema(description = "In-app notification via WebSocket")
    IN_APP,
    
    @Schema(description = "Email notification")
    EMAIL,
    
    @Schema(description = "SMS notification")
    SMS,
    
    @Schema(description = "WhatsApp notification")
    WHATSAPP
}
// src/main/java/com/sm/oms/service/model/NotificationRequest.java
package com.sm.oms.service.model;

import com.sm.oms.domain.entity.enums.NotificationChannel;
import com.sm.oms.domain.entity.enums.NotificationTrigger;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

/**
 * Unified notification request model
 * Used by NotificationDispatcherService to send notifications across channels
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationRequest {
    
    // ========== IDENTIFICATION ==========
    private UUID trackingId;
    private String trackingNumber;
    private NotificationTrigger trigger;
    
    // ========== RECIPIENTS ==========
    private List<String> emails;
    private List<String> phones;
    private List<String> whatsappNumbers;
    private List<UUID> userIds; // For IN_APP notifications
    
    // ========== CHANNELS ==========
    private List<NotificationChannel> channels;
    
    // ========== CONTENT ==========
    private String title;
    private String message;
    private NotificationPriority priority;
    private Map<String, Object> additionalData;
    
    // ========== METADATA ==========
    private LocalDateTime timestamp;
    
    public enum NotificationPriority {
        LOW,
        NORMAL,
        HIGH,
        URGENT
    }
}
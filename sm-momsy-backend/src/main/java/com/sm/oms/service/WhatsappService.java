// src/main/java/com/sm/oms/service/WhatsappService.java
package com.sm.oms.service;

import com.sm.oms.service.model.NotificationRequest;

/**
 * WhatsApp notification service
 * To be implemented with WhatsApp Business API or Twilio API
 */
public interface WhatsappService {
    
    /**
     * Send WhatsApp message
     * 
     * @param phoneNumber Recipient phone number (E.164 format)
     * @param message Message content
     */
    void sendWhatsappMessage(String phoneNumber, String message);
    
    /**
     * Send tracking notification via WhatsApp
     * 
     * @param phoneNumber Recipient phone number
     * @param request Notification request
     */
    void sendTrackingNotification(String phoneNumber, NotificationRequest request);
}
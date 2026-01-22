// src/main/java/com/sm/oms/service/SmsService.java
package com.sm.oms.service;

import com.sm.oms.service.model.NotificationRequest;

/**
 * SMS notification service
 * To be implemented with SMS provider (Twilio, AWS SNS, etc.)
 */
public interface SmsService {
    
    /**
     * Send SMS notification
     * 
     * @param phoneNumber Recipient phone number (E.164 format)
     * @param message Message content
     */
    void sendSms(String phoneNumber, String message);
    
    /**
     * Send tracking notification via SMS
     * 
     * @param phoneNumber Recipient phone number
     * @param request Notification request
     */
    void sendTrackingNotification(String phoneNumber, NotificationRequest request);
}
// src/main/java/com/sm/oms/service/impl/SmsServiceImpl.java
package com.sm.oms.service.impl;

import com.sm.oms.config.ApplicationProperties;
import com.sm.oms.service.SmsService;
import com.sm.oms.service.model.NotificationRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * SMS Service Implementation
 * Ready for integration with SMS provider (Twilio, AWS SNS, etc.)
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class SmsServiceImpl implements SmsService {

    private final ApplicationProperties applicationProperties;

    @Override
    public void sendSms(String phoneNumber, String message) {
        if (!applicationProperties.getDeploy().isSendSmsEnabled()) {
            log.debug("SMS sending disabled globally");
            return;
        }

        log.info("📱 Sending SMS to: {}", phoneNumber);
        log.debug("SMS content: {}", message);

        // TODO: Integrate with SMS provider
        // Example with Twilio:
        /*
        try {
            Message twilioMessage = Message.creator(
                new PhoneNumber(phoneNumber),
                new PhoneNumber(twilioConfig.getFromNumber()),
                message
            ).create();
            
            log.info("✅ SMS sent successfully. SID: {}", twilioMessage.getSid());
        } catch (Exception ex) {
            log.error("❌ Failed to send SMS to {}: {}", phoneNumber, ex.getMessage());
            throw new RuntimeException("Failed to send SMS", ex);
        }
        */

        // For now, just log
        log.warn("SMS provider not configured - message would be sent to: {}", phoneNumber);
    }

    @Override
    public void sendTrackingNotification(String phoneNumber, NotificationRequest request) {
        String message = buildSmsMessage(request);
        sendSms(phoneNumber, message);
    }

    /**
     * Build SMS message content (keep it short for SMS)
     */
    private String buildSmsMessage(NotificationRequest request) {
        String priorityPrefix = "";
        
        if (request.getPriority() == NotificationRequest.NotificationPriority.URGENT) {
            priorityPrefix = "[URGENT] ";
        } else if (request.getPriority() == NotificationRequest.NotificationPriority.HIGH) {
            priorityPrefix = "[HIGH] ";
        }
        
        // SMS should be concise (max 160 chars for single message)
        return String.format(
            "%s%s\n\nTracking: %s\n%s\n\nView details: %s/tracking/%s",
            priorityPrefix,
            request.getTitle(),
            request.getTrackingNumber(),
            truncateMessage(request.getMessage(), 80),
            applicationProperties.getFrontendUrl(),
            request.getTrackingId()
        );
    }

    private String truncateMessage(String message, int maxLength) {
        if (message == null) return "";
        if (message.length() <= maxLength) return message;
        return message.substring(0, maxLength - 3) + "...";
    }
}
// src/main/java/com/sm/oms/service/impl/WhatsappServiceImpl.java
package com.sm.oms.service.impl;

import com.sm.oms.config.ApplicationProperties;
import com.sm.oms.service.WhatsappService;
import com.sm.oms.service.model.NotificationRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;

/**
 * WhatsApp Service Implementation
 * Ready for integration with WhatsApp Business API or Twilio
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class WhatsappServiceImpl implements WhatsappService {

    private final ApplicationProperties applicationProperties;

    @Override
    public void sendWhatsappMessage(String phoneNumber, String message) {
        if (!applicationProperties.getDeploy().isSendWhatsappEnabled()) {
            log.debug("WhatsApp sending disabled globally");
            return;
        }

        log.info("💬 Sending WhatsApp to: {}", phoneNumber);
        log.debug("WhatsApp content: {}", message);

        // TODO: Integrate with WhatsApp Business API or Twilio
        // Example with Twilio WhatsApp:
        /*
        try {
            Message whatsappMessage = Message.creator(
                new PhoneNumber("whatsapp:" + phoneNumber),
                new PhoneNumber("whatsapp:" + twilioConfig.getFromNumber()),
                message
            ).create();
            
            log.info("✅ WhatsApp sent successfully. SID: {}", whatsappMessage.getSid());
        } catch (Exception ex) {
            log.error("❌ Failed to send WhatsApp to {}: {}", phoneNumber, ex.getMessage());
            throw new RuntimeException("Failed to send WhatsApp", ex);
        }
        */

        // For now, just log
        log.warn("WhatsApp provider not configured - message would be sent to: {}", phoneNumber);
    }

    @Override
    public void sendTrackingNotification(String phoneNumber, NotificationRequest request) {
        String message = buildWhatsappMessage(request);
        sendWhatsappMessage(phoneNumber, message);
    }

    /**
     * Build WhatsApp message content
     * WhatsApp supports longer messages than SMS and better formatting
     */
    private String buildWhatsappMessage(NotificationRequest request) {
        StringBuilder message = new StringBuilder();
        
        // Add priority emoji
        String priorityEmoji = getPriorityEmoji(request.getPriority());
        if (priorityEmoji != null) {
            message.append(priorityEmoji).append(" ");
        }
        
        // Title
        message.append("*").append(request.getTitle()).append("*\n\n");
        
        // Message content
        message.append(request.getMessage()).append("\n\n");
        
        // Details
        message.append("📦 *Tracking:* ").append(request.getTrackingNumber()).append("\n");
        message.append("🕐 *Time:* ").append(
            request.getTimestamp().format(
                java.time.format.DateTimeFormatter.ofPattern("MMM dd, yyyy HH:mm")
            )
        ).append("\n");
        
        // Additional info if available
        if (request.getAdditionalData() != null) {
            String carrierName = (String) request.getAdditionalData().get("carrierName");
            if (carrierName != null) {
                message.append("🚢 *Carrier:* ").append(carrierName).append("\n");
            }
        }
        
        // Link
        message.append("\n🔗 View details: ");
        message.append(applicationProperties.getFrontendUrl());
        message.append("/tracking/").append(request.getTrackingId());
        
        // Footer
        message.append("\n\n_SM Momsy - Automated Notification_");
        
        return message.toString();
    }

    private String getPriorityEmoji(NotificationRequest.NotificationPriority priority) {
        switch (priority) {
            case URGENT:
                return "🚨";
            case HIGH:
                return "⚠️";
            case NORMAL:
                return "📋";
            case LOW:
                return "ℹ️";
            default:
                return null;
        }
    }
}
// src/main/java/com/sm/oms/service/impl/NotificationDispatcherServiceImpl.java
package com.sm.oms.service.impl;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;
import org.springframework.util.CollectionUtils;

import com.sm.oms.config.ApplicationProperties;
import com.sm.oms.domain.entity.TrackingAlert;
import com.sm.oms.domain.entity.TrackingContainer;
import com.sm.oms.domain.entity.enums.NotificationChannel;
import com.sm.oms.domain.entity.enums.NotificationTrigger;
import com.sm.oms.service.EmailService;
import com.sm.oms.service.NotificationDispatcherService;
import com.sm.oms.service.NotificationService;
import com.sm.oms.service.SmsService;
import com.sm.oms.service.WhatsappService;
import com.sm.oms.service.model.NotificationRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationDispatcherServiceImpl implements NotificationDispatcherService {

    private final EmailService emailService;
    private final NotificationService notificationService;
    private final ApplicationProperties applicationProperties;
    
     private final SmsService smsService;
     private final WhatsappService whatsappService;
    
    private static final DateTimeFormatter DATE_FORMATTER = DateTimeFormatter.ofPattern("MMM dd, yyyy HH:mm");

    @Override
    public void dispatch(NotificationRequest request) {
        if (request == null || CollectionUtils.isEmpty(request.getChannels())) {
            log.debug("No channels specified for notification");
            return;
        }

        log.info("📨 Dispatching notification: trigger={}, channels={}, tracking={}", 
            request.getTrigger(), 
            request.getChannels(), 
            request.getTrackingNumber()
        );

        for (NotificationChannel channel : request.getChannels()) {
            try {
                dispatchToChannel(channel, request);
            } catch (Exception ex) {
                log.error("❌ Failed to send notification via {}: {}", channel, ex.getMessage(), ex);
                // Continue with other channels even if one fails
            }
        }
    }

    @Override
    public void notifyAlert(TrackingAlert alert) {
        if (alert == null || alert.getTracking() == null) {
            log.warn("⚠️ Cannot notify: alert or tracking is null");
            return;
        }

        TrackingContainer tracking = alert.getTracking();
        
        // Check if should notify
        if (!shouldNotify(tracking)) {
            log.debug("Notifications disabled for tracking: {}", tracking.getTrackingNumber());
            return;
        }

        // Extract notification config
        NotificationConfig config = extractNotificationConfig(tracking);
        
        // Check if alert trigger is enabled
        if (!config.triggers.getOrDefault("alerts", true)) {
            log.debug("Alert notifications disabled in config");
            return;
        }

        // Build notification request
        NotificationRequest request = NotificationRequest.builder()
            .trackingId(tracking.getId())
            .trackingNumber(tracking.getTrackingNumber())
            .trigger(NotificationTrigger.ALERT_CREATED)
            .title(String.format("🚨 Alert: %s", alert.getTitle()))
            .message(buildAlertMessage(alert, tracking))
            .priority(mapAlertSeverityToPriority(alert.getSeverity()))
            .channels(config.channels)
            .emails(config.emails)
            .phones(config.phones)
            .whatsappNumbers(config.whatsappNumbers)
            .userIds(extractUserIds(tracking))
            .timestamp(LocalDateTime.now())
            .additionalData(buildAlertAdditionalData(alert, tracking))
            .build();

        dispatch(request);
    }

    @Override
    public void notifyArrivingSoon(TrackingContainer tracking, int daysUntilArrival) {
        if (tracking == null) {
            return;
        }

        if (!shouldNotify(tracking)) {
            log.debug("Notifications disabled for tracking: {}", tracking.getTrackingNumber());
            return;
        }

        NotificationConfig config = extractNotificationConfig(tracking);
        
        // Check if ETA imminent trigger is enabled
        if (!config.triggers.getOrDefault("etaImminent", false)) {
            log.debug("ETA imminent notifications disabled in config");
            return;
        }

        String urgencyEmoji = daysUntilArrival <= 2 ? "⚡" : "📦";
        String timeframe = daysUntilArrival == 0 ? "today" : 
                          daysUntilArrival == 1 ? "tomorrow" : 
                          String.format("in %d days", daysUntilArrival);

        NotificationRequest request = NotificationRequest.builder()
            .trackingId(tracking.getId())
            .trackingNumber(tracking.getTrackingNumber())
            .trigger(NotificationTrigger.ETA_IMMINENT)
            .title(String.format("%s Container Arriving Soon", urgencyEmoji))
            .message(buildArrivingSoonMessage(tracking, daysUntilArrival, timeframe))
            .priority(daysUntilArrival <= 2 ? NotificationRequest.NotificationPriority.HIGH : 
                                             NotificationRequest.NotificationPriority.NORMAL)
            .channels(config.channels)
            .emails(config.emails)
            .phones(config.phones)
            .whatsappNumbers(config.whatsappNumbers)
            .userIds(extractUserIds(tracking))
            .timestamp(LocalDateTime.now())
            .additionalData(buildArrivingSoonAdditionalData(tracking, daysUntilArrival))
            .build();

        dispatch(request);
    }

    @Override
    public void notifyStatusChange(
        TrackingContainer tracking, 
        String oldStatus, 
        String newStatus,
        int newEventsCount
    ) {
        if (tracking == null) {
            return;
        }

        if (!shouldNotify(tracking)) {
            log.debug("Notifications disabled for tracking: {}", tracking.getTrackingNumber());
            return;
        }

        NotificationConfig config = extractNotificationConfig(tracking);
        
        // Check if status change OR all updates trigger is enabled
        boolean statusChangeEnabled = config.triggers.getOrDefault("statusChange", false);
        boolean allUpdatesEnabled = config.triggers.getOrDefault("allUpdates", false);
        
        if (!statusChangeEnabled && !allUpdatesEnabled) {
            log.debug("Status change and all updates notifications disabled in config");
            return;
        }

        // Determine if this is a status change or just new events
        boolean hasStatusChange = oldStatus != null && newStatus != null && !oldStatus.equals(newStatus);
        
        // Build unified message
        StringBuilder message = new StringBuilder();
        message.append(String.format("Your tracking %s has been updated.\n\n", tracking.getTrackingNumber()));

        // Include new events count
        if (newEventsCount > 0) {
            message.append(String.format("📦 %d new event%s recorded\n", 
                newEventsCount, 
                newEventsCount > 1 ? "s" : ""));
        }

        message.append(String.format("\nCurrent Location: %s\n",
            tracking.getCurrentLocation() != null ? tracking.getCurrentLocation() : "Unknown"));

        if (tracking.getCurrentEta() != null) {
            message.append(String.format("Estimated Arrival: %s\n",
                tracking.getCurrentEta().format(DATE_FORMATTER)));
        }

        // Add progress information if available
        if (tracking.getProgressPercentage() != null) {
            message.append(String.format("Progress: %d%%\n", tracking.getProgressPercentage()));
        }

        message.append(String.format("\nCarrier: %s", tracking.getCarrier().getName()));

        // Determine title based on update type
        String title;
        if (hasStatusChange && newEventsCount > 0) {
            title = String.format("📦 Status & Events Update: %s", tracking.getTrackingNumber());
        } else if (hasStatusChange) {
            title = String.format("📊 Status Update: %s", tracking.getTrackingNumber());
        } else {
            title = String.format("📦 New Events: %s", tracking.getTrackingNumber());
        }

        NotificationRequest request = NotificationRequest.builder()
            .trackingId(tracking.getId())
            .trackingNumber(tracking.getTrackingNumber())
            .trigger(hasStatusChange ? NotificationTrigger.STATUS_CHANGE : NotificationTrigger.ALL_UPDATES)
            .title(title)
            .message(message.toString())
            .priority(NotificationRequest.NotificationPriority.NORMAL)
            .channels(config.channels)
            .emails(config.emails)
            .phones(config.phones)
            .whatsappNumbers(config.whatsappNumbers)
            .userIds(extractUserIds(tracking))
            .timestamp(LocalDateTime.now())
            .additionalData(buildUnifiedUpdateAdditionalData(tracking, oldStatus, newStatus, newEventsCount))
            .build();

        dispatch(request);
        
        log.info("✅ Unified update notification sent for: {} (status changed: {}, new events: {})",
            tracking.getTrackingNumber(), hasStatusChange, newEventsCount);
    }

    // ==================== HELPER METHOD ====================

    /**
     * Build additional data for unified update notification
     */
    private Map<String, Object> buildUnifiedUpdateAdditionalData(
        TrackingContainer tracking, 
        String oldStatus, 
        String newStatus,
        int newEventsCount
    ) {
        Map<String, Object> data = new HashMap<>();
        
        data.put("newEventsCount", newEventsCount);
        data.put("carrierName", tracking.getCarrier().getName());
        data.put("carrierCode", tracking.getCarrier().getCode());
        data.put("currentLocation", tracking.getCurrentLocation());
        
        if (oldStatus != null) {
            data.put("oldLifecycleState", oldStatus);
        }
        if (newStatus != null) {
            data.put("newLifecycleState", newStatus);
        }
        
        data.put("eta", tracking.getCurrentEta() != null ? tracking.getCurrentEta().toString() : null);
        
        if (tracking.getProgressPercentage() != null) {
            data.put("progressPercentage", tracking.getProgressPercentage());
        }
        
        if (tracking.getDelayDays() != null) {
            data.put("delayDays", tracking.getDelayDays());
        }
        
        return data;
    }

    @Override
    public boolean shouldNotify(TrackingContainer tracking) {
        if (tracking == null) {
            return false;
        }

        // Check notification window (8:00 - 20:00)
        if (!isWithinNotificationWindow()) {
            log.debug("Outside notification window");
            return false;
        }

        // Check if tracking has notification config
        Map<String, Object> config = tracking.getConfig();
        if (config == null || !config.containsKey("notifications")) {
            log.debug("No notification config found");
            return false;
        }

        return true;
    }

    // ==================== PRIVATE HELPER METHODS ====================

    /**
     * Dispatch to specific channel
     */
    private void dispatchToChannel(NotificationChannel channel, NotificationRequest request) {
        switch (channel) {
            case IN_APP:
                sendInAppNotification(request);
                break;
            case EMAIL:
                sendEmailNotification(request);
                break;
            case SMS:
                sendSmsNotification(request);
                break;
            case WHATSAPP:
                sendWhatsappNotification(request);
                break;
            default:
                log.warn("Unknown notification channel: {}", channel);
        }
    }

    /**
     * Send IN_APP notification via WebSocket
     */
    private void sendInAppNotification(NotificationRequest request) {
        if (!applicationProperties.getWebsocket().isEnabled()) {
            log.debug("WebSocket notifications disabled globally");
            return;
        }

        if (CollectionUtils.isEmpty(request.getUserIds())) {
            log.debug("No user IDs specified for IN_APP notification");
            return;
        }

        Map<String, Object> notification = new HashMap<>();
        notification.put("type", "TRACKING_NOTIFICATION");
        notification.put("trigger", request.getTrigger().name());
        notification.put("trackingId", request.getTrackingId().toString());
        notification.put("trackingNumber", request.getTrackingNumber());
        notification.put("title", request.getTitle());
        notification.put("message", request.getMessage());
        notification.put("priority", request.getPriority().name());
        notification.put("timestamp", request.getTimestamp());
        
        if (request.getAdditionalData() != null) {
            notification.putAll(request.getAdditionalData());
        }

        // Send to each user
        for (UUID userId : request.getUserIds()) {
            try {
                notificationService.sendToUser(userId, notification);
                log.debug("✅ IN_APP notification sent to user: {}", userId);
            } catch (Exception ex) {
                log.error("Failed to send IN_APP notification to user {}: {}", userId, ex.getMessage());
            }
        }
    }

    /**
     * Send EMAIL notification
     */
    private void sendEmailNotification(NotificationRequest request) {
        if (!applicationProperties.getDeploy().isSendEmailsEnabled()) {
            log.debug("Email notifications disabled globally");
            return;
        }

        if (CollectionUtils.isEmpty(request.getEmails())) {
            log.debug("No email addresses specified");
            return;
        }

        for (String email : request.getEmails()) {
            try {
                sendTrackingNotificationEmail(email, request);
                log.info("✅ EMAIL notification sent to: {}", email);
            } catch (Exception ex) {
                log.error("Failed to send EMAIL notification to {}: {}", email, ex.getMessage());
            }
        }
    }

    /**
     * Send SMS notification
     */
    private void sendSmsNotification(NotificationRequest request) {
        if (!applicationProperties.getDeploy().isSendSmsEnabled()) {
            log.debug("SMS notifications disabled globally");
            return;
        }

        if (CollectionUtils.isEmpty(request.getPhones())) {
            log.debug("No phone numbers specified");
            return;
        }

        for (String phone : request.getPhones()) {
            try {
                smsService.sendTrackingNotification(phone, request);
                log.info("✅ SMS notification sent to: {}", phone);
            } catch (Exception ex) {
                log.error("Failed to send SMS notification to {}: {}", phone, ex.getMessage());
            }
        }
    }

    /**
     * Send WhatsApp notification
     */
    private void sendWhatsappNotification(NotificationRequest request) {
        if (!applicationProperties.getDeploy().isSendWhatsappEnabled()) {
            log.debug("WhatsApp notifications disabled globally");
            return;
        }

        if (CollectionUtils.isEmpty(request.getWhatsappNumbers())) {
            log.debug("No WhatsApp numbers specified");
            return;
        }

        for (String number : request.getWhatsappNumbers()) {
            try {
                whatsappService.sendTrackingNotification(number, request);
                log.info("✅ WhatsApp notification sent to: {}", number);
            } catch (Exception ex) {
                log.error("Failed to send WhatsApp notification to {}: {}", number, ex.getMessage());
            }
        }
    }

    /**
     * Send tracking notification email using EmailService
     */
    private void sendTrackingNotificationEmail(String toEmail, NotificationRequest request) {
        try {
            String subject = buildEmailSubject(request);
            String htmlContent = buildEmailContent(request);
            
            emailService.sendTrackingNotification(toEmail, subject, htmlContent);
            log.info("✅ EMAIL notification sent to: {}", toEmail);
        } catch (Exception ex) {
            log.error("❌ Failed to send EMAIL notification to {}: {}", toEmail, ex.getMessage());
            throw ex;
        }
    }

    /**
     * Extract notification configuration from tracking
     */
    @SuppressWarnings("unchecked")
    private NotificationConfig extractNotificationConfig(TrackingContainer tracking) {
        Map<String, Object> config = tracking.getConfig();
        if (config == null || !config.containsKey("notifications")) {
            return new NotificationConfig();
        }

        Map<String, Object> notifConfig = (Map<String, Object>) config.get("notifications");
        
        NotificationConfig result = new NotificationConfig();
        
        // Extract channels
        if (notifConfig.containsKey("channels")) {
            List<String> channelStrings = (List<String>) notifConfig.get("channels");
            result.channels = channelStrings.stream()
                .map(this::parseChannel)
                .filter(Objects::nonNull)
                .collect(Collectors.toList());
        }
        
        // Extract emails
        if (notifConfig.containsKey("emails")) {
            result.emails = (List<String>) notifConfig.get("emails");
        }
        
        // Extract phones
        if (notifConfig.containsKey("phones")) {
            result.phones = (List<String>) notifConfig.get("phones");
        }
        
        // Extract WhatsApp numbers
        if (notifConfig.containsKey("whatsappNumbers")) {
            result.whatsappNumbers = (List<String>) notifConfig.get("whatsappNumbers");
        }
        
        // Extract triggers
        if (notifConfig.containsKey("triggers")) {
            result.triggers = (Map<String, Boolean>) notifConfig.get("triggers");
        }
        
        return result;
    }

    /**
     * Extract user IDs from tracking (creator + location users)
     */
    private List<UUID> extractUserIds(TrackingContainer tracking) {
        List<UUID> userIds = new ArrayList<>();
        
        // Add creator
        if (tracking.getCreatedBy() != null) {
            userIds.add(tracking.getCreatedBy().getId());
        }
        
        // TODO: Add users from tracking locations if needed
        // This would require querying users by location
        
        return userIds;
    }

    /**
     * Parse notification channel from string
     */
    private NotificationChannel parseChannel(String channelStr) {
        try {
            return NotificationChannel.valueOf(channelStr.toUpperCase());
        } catch (IllegalArgumentException ex) {
            log.warn("Invalid notification channel: {}", channelStr);
            return null;
        }
    }

    /**
     * Check if current time is within notification window (8:00 - 20:00)
     */
    private boolean isWithinNotificationWindow() {
        int currentHour = LocalDateTime.now().getHour();
        return currentHour >= 8 && currentHour < 20;
    }

    /**
     * Map alert severity to notification priority
     */
    private NotificationRequest.NotificationPriority mapAlertSeverityToPriority(
        com.sm.oms.domain.entity.enums.AlertSeverity severity
    ) {
        switch (severity) {
            case CRITICAL:
                return NotificationRequest.NotificationPriority.URGENT;
            case ERROR:
                return NotificationRequest.NotificationPriority.HIGH;
            case WARNING:
                return NotificationRequest.NotificationPriority.NORMAL;
            case INFO:
            default:
                return NotificationRequest.NotificationPriority.LOW;
        }
    }

    // ==================== MESSAGE BUILDERS ====================

    private String buildAlertMessage(TrackingAlert alert, TrackingContainer tracking) {
        return String.format(
            "Alert for tracking %s (%s):\n\n%s\n\nSeverity: %s\nImpact: %s",
            tracking.getTrackingNumber(),
            tracking.getCarrier().getName(),
            alert.getMessage(),
            alert.getSeverity(),
            alert.getImpact() != null ? alert.getImpact() : "Unknown"
        );
    }

    private String buildArrivingSoonMessage(TrackingContainer tracking, int daysUntilArrival, String timeframe) {
        return String.format(
            "Container %s is arriving %s.\n\nCarrier: %s\nCurrent Location: %s\nETA: %s\n\nPlease prepare for customs clearance and delivery.",
            tracking.getTrackingNumber(),
            timeframe,
            tracking.getCarrier().getName(),
            tracking.getCurrentLocation() != null ? tracking.getCurrentLocation() : "Unknown",
            tracking.getCurrentEta() != null ? tracking.getCurrentEta().format(DATE_FORMATTER) : "Unknown"
        );
    }

    private Map<String, Object> buildAlertAdditionalData(TrackingAlert alert, TrackingContainer tracking) {
        Map<String, Object> data = new HashMap<>();
        data.put("alertId", alert.getId().toString());
        data.put("alertType", alert.getAlertType().name());
        data.put("alertSeverity", alert.getSeverity().name());
        data.put("carrierName", tracking.getCarrier().getName());
        data.put("carrierCode", tracking.getCarrier().getCode());
        return data;
    }

    private Map<String, Object> buildArrivingSoonAdditionalData(TrackingContainer tracking, int daysUntilArrival) {
        Map<String, Object> data = new HashMap<>();
        data.put("daysUntilArrival", daysUntilArrival);
        data.put("eta", tracking.getCurrentEta() != null ? tracking.getCurrentEta().toString() : null);
        data.put("carrierName", tracking.getCarrier().getName());
        data.put("carrierCode", tracking.getCarrier().getCode());
        return data;
    }

    
    /**
     * Build email subject based on trigger and priority
     */
    private String buildEmailSubject(NotificationRequest request) {
        String prefix = "";
        
        switch (request.getPriority()) {
            case URGENT:
                prefix = "🚨 [URGENT] ";
                break;
            case HIGH:
                prefix = "⚠️ [HIGH] ";
                break;
            case NORMAL:
                prefix = "📋 ";
                break;
            case LOW:
                prefix = "ℹ️ ";
                break;
        }
        
        return String.format("%s%s - SM Momsy", prefix, request.getTitle());
    }

    /**
     * Build comprehensive HTML email content
     */
    private String buildEmailContent(NotificationRequest request) {
        String priorityClass = request.getPriority().name().toLowerCase();
        String priorityColor = getPriorityColor(request.getPriority());
        
        StringBuilder additionalInfo = new StringBuilder();
        if (request.getAdditionalData() != null) {
            additionalInfo.append("<div style='margin-top: 20px; padding: 15px; background-color: #f0f0f0; border-radius: 5px;'>");
            additionalInfo.append("<h3 style='margin-top: 0;'>Additional Information</h3>");
            additionalInfo.append("<ul style='margin: 0; padding-left: 20px;'>");
            
            for (Map.Entry<String, Object> entry : request.getAdditionalData().entrySet()) {
                if (entry.getValue() != null) {
                    additionalInfo.append(String.format(
                        "<li><strong>%s:</strong> %s</li>",
                        formatFieldName(entry.getKey()),
                        entry.getValue()
                    ));
                }
            }
            
            additionalInfo.append("</ul></div>");
        }
        
        return String.format(
            """
            <!DOCTYPE html>
            <html>
            <head>
                <meta name="viewport" content="width=device-width, initial-scale=1.0">
                <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
                <style>
                    body { 
                        font-family: Arial, sans-serif; 
                        line-height: 1.6; 
                        color: #333333; 
                        margin: 0; 
                        padding: 0; 
                        background-color: #f4f4f4;
                    }
                    .container { 
                        max-width: 600px; 
                        margin: 0 auto; 
                        padding: 20px; 
                        background-color: #ffffff;
                    }
                    .header { 
                        background-color: #1976d2; 
                        color: #ffffff; 
                        padding: 30px 20px; 
                        text-align: center; 
                        border-radius: 5px 5px 0 0;
                    }
                    .header h1 { 
                        margin: 0; 
                        font-size: 24px;
                    }
                    .content { 
                        background-color: #ffffff; 
                        padding: 30px; 
                        border-left: 4px solid %s;
                    }
                    .priority-badge {
                        display: inline-block;
                        padding: 5px 10px;
                        background-color: %s;
                        color: white;
                        border-radius: 3px;
                        font-size: 12px;
                        font-weight: bold;
                        text-transform: uppercase;
                        margin-bottom: 15px;
                    }
                    .message-box {
                        background-color: #f9f9f9;
                        padding: 20px;
                        border-radius: 5px;
                        margin: 20px 0;
                        white-space: pre-line;
                    }
                    .info-table {
                        width: 100%%;
                        margin: 20px 0;
                        border-collapse: collapse;
                    }
                    .info-table td {
                        padding: 10px;
                        border-bottom: 1px solid #e0e0e0;
                    }
                    .info-table td:first-child {
                        font-weight: bold;
                        width: 40%%;
                    }
                    .footer { 
                        text-align: center; 
                        color: #666666; 
                        font-size: 12px; 
                        margin-top: 20px; 
                        padding: 20px;
                    }
                    .action-button {
                        display: inline-block;
                        padding: 12px 30px;
                        background-color: #1976d2;
                        color: white !important;
                        text-decoration: none;
                        border-radius: 5px;
                        margin: 20px 0;
                        font-weight: bold;
                    }
                    @media only screen and (max-width: 600px) {
                        .container { 
                            width: 100%% !important; 
                            padding: 10px !important;
                        }
                        .content { 
                            padding: 20px !important;
                        }
                    }
                </style>
            </head>
            <body>
                <div class="container">
                    <div class="header">
                        <h1>🚢 SM Momsy</h1>
                        <p style="margin: 5px 0 0 0; font-size: 14px;">Container Tracking Notification</p>
                    </div>
                    <div class="content">
                        <div class="priority-badge">%s Priority</div>
                        <h2 style="margin-top: 10px; color: #1976d2;">%s</h2>
                        
                        <div class="message-box">
                            %s
                        </div>
                        
                        <table class="info-table">
                            <tr>
                                <td>Tracking Number</td>
                                <td><strong>%s</strong></td>
                            </tr>
                            <tr>
                                <td>Trigger</td>
                                <td>%s</td>
                            </tr>
                            <tr>
                                <td>Timestamp</td>
                                <td>%s</td>
                            </tr>
                        </table>
                        
                        %s
                        
                        <center>
                            <a href="%s/track-container/%s" class="action-button">
                                View Tracking Details
                            </a>
                        </center>
                    </div>
                    <div class="footer">
                        <p>&copy; 2026 SM Momsy. All rights reserved.</p>
                        <p>This is an automated message, please do not reply.</p>
                        <p style="color: #999; font-size: 11px; margin-top: 10px;">
                            You are receiving this email because you are subscribed to notifications for this tracking.
                        </p>
                    </div>
                </div>
            </body>
            </html>
            """,
            priorityColor,                                          // Border color
            priorityColor,                                          // Badge background
            request.getPriority().name(),                          // Priority badge text
            request.getTitle(),                                    // Title
            request.getMessage().replace("\n", "<br>"),           // Message
            request.getTrackingNumber(),                          // Tracking number
            formatTrigger(request.getTrigger()),                  // Trigger
            request.getTimestamp().format(DATE_FORMATTER),        // Timestamp
            additionalInfo.toString(),                            // Additional info
            applicationProperties.getFrontendUrl(),               // Frontend URL
            request.getTrackingId()                              // Tracking ID
        );
    }

    private String getPriorityColor(NotificationRequest.NotificationPriority priority) {
        switch (priority) {
            case URGENT:
                return "#f44336";  // Red
            case HIGH:
                return "#ff9800";  // Orange
            case NORMAL:
                return "#2196f3";  // Blue
            case LOW:
            default:
                return "#4caf50";  // Green
        }
    }

    private String formatFieldName(String fieldName) {
        // Convert camelCase to Title Case
        return Arrays.stream(fieldName.replaceAll("([A-Z])", " $1").split("\\s+"))
            .map(word -> word.substring(0, 1).toUpperCase() + word.substring(1))
            .collect(Collectors.joining(" "));
    }

    private String formatTrigger(NotificationTrigger trigger) {
        if (trigger == null) return "Unknown";
        
        return Arrays.stream(trigger.name().split("_"))
            .map(word -> word.charAt(0) + word.substring(1).toLowerCase())
            .collect(Collectors.joining(" "));
    }
    /**
     * Helper class for notification configuration
     */
    static class NotificationConfig {
	    List<NotificationChannel> channels = new ArrayList<>();
	    List<String> emails = new ArrayList<>();
	    List<String> phones = new ArrayList<>();
	    List<String> whatsappNumbers = new ArrayList<>();
	    Map<String, Boolean> triggers = new HashMap<>();
    }
}
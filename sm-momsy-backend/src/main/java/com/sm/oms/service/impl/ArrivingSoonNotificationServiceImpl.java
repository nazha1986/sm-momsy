// src/main/java/com/sm/oms/service/impl/ArrivingSoonNotificationServiceImpl.java
package com.sm.oms.service.impl;

import com.sm.oms.domain.entity.TrackingContainer;
import com.sm.oms.domain.repository.TrackingContainerRepository;
import com.sm.oms.service.NotificationDispatcherService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.List;

/**
 * Scheduled service to send "arriving soon" notifications
 * Runs daily to check for containers arriving within threshold
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class ArrivingSoonNotificationServiceImpl {

    private final TrackingContainerRepository trackingRepository;
    private final NotificationDispatcherService notificationDispatcher;

    /**
     * Check for containers arriving soon and send notifications
     * Runs every day at 09:00
     */
    @Scheduled(cron = "0 0 9 * * *")
    @Transactional(readOnly = true)
    public void checkArrivingSoonContainers() {
        log.info("📦 Checking for containers arriving soon...");
        
        LocalDateTime now = LocalDateTime.now();
        
        // Check for containers arriving in next 7 days
        LocalDateTime threshold = now.plusDays(7);
        
        List<TrackingContainer> arrivingSoon = trackingRepository.findArrivingSoon(
            now, 
            threshold, 
            List.of(), // All locations
            org.springframework.data.domain.PageRequest.of(0, 100)
        );

        log.info("Found {} containers arriving within 7 days", arrivingSoon.size());

        int notificationsSent = 0;
        
        for (TrackingContainer tracking : arrivingSoon) {
            try {
                if (tracking.getCurrentEta() == null) {
                    continue;
                }
                
                int daysUntil = (int) ChronoUnit.DAYS.between(now, tracking.getCurrentEta());
                
                // Send notification for containers arriving in 7, 3, 2, 1, 0 days
                if (shouldSendDailyNotification(daysUntil)) {
                    notificationDispatcher.notifyArrivingSoon(tracking, daysUntil);
                    notificationsSent++;
                    
                    log.info("✅ Sent arriving soon notification for {} (arriving in {} days)", 
                        tracking.getTrackingNumber(), daysUntil);
                }
                
            } catch (Exception ex) {
                log.error("Failed to send arriving soon notification for {}: {}", 
                    tracking.getTrackingNumber(), ex.getMessage());
            }
        }

        log.info("📨 Sent {} arriving soon notifications", notificationsSent);
    }

    /**
     * Determine if daily notification should be sent based on days until arrival
     * Send at key milestones: 7, 3, 2, 1, 0 days
     */
    private boolean shouldSendDailyNotification(int daysUntil) {
        return daysUntil == 7 || daysUntil == 3 || daysUntil == 2 || 
               daysUntil == 1 || daysUntil == 0;
    }
}
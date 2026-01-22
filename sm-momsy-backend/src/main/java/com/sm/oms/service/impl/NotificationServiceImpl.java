package com.sm.oms.service.impl;

import com.sm.oms.config.ApplicationProperties;
import com.sm.oms.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

@Slf4j
@Service
@RequiredArgsConstructor
public class NotificationServiceImpl implements NotificationService {

    private final SimpMessagingTemplate messagingTemplate;
    private final ApplicationProperties applicationProperties;
    
    // Session ID -> User ID mapping
    private final Map<String, UUID> activeSessions = new ConcurrentHashMap<>();
    
    // User ID -> Session ID mapping (for quick lookup)
    private final Map<UUID, String> userSessions = new ConcurrentHashMap<>();

    @Override
    public void registerSession(String sessionId, UUID userId) {
        activeSessions.put(sessionId, userId);
        userSessions.put(userId, sessionId);
        log.info("Registered session {} for user {}", sessionId, userId);
    }

    @Override
    public void unregisterSession(String sessionId) {
        UUID userId = activeSessions.remove(sessionId);
        if (userId != null) {
            userSessions.remove(userId);
            log.info("Unregistered session {} for user {}", sessionId, userId);
        }
    }

    @Override
    public void broadcastToAll(Map<String, Object> notification) {
        String destination = applicationProperties.getWebsocket().getTopic().getNotificationPath();
        messagingTemplate.convertAndSend(destination, notification);
        log.info("Broadcasted notification to all users");
    }

    @Override
    public void sendToUser(UUID userId, Map<String, Object> notification) {
        String sessionId = userSessions.get(userId);
        
        if (sessionId != null) {
            String destination = applicationProperties.getWebsocket().getTopic().getNotificationPath();
            messagingTemplate.convertAndSendToUser(
                sessionId,
                destination,
                notification
            );
            log.info("Sent notification to user {} via session {}", userId, sessionId);
        } else {
            log.warn("No active session found for user {}", userId);
        }
    }

    @Override
    public Map<String, UUID> getActiveSessions() {
        return Map.copyOf(activeSessions);
    }
}
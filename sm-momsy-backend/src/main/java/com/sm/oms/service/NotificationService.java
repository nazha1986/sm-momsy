package com.sm.oms.service;

import java.util.Map;
import java.util.UUID;

public interface NotificationService {
    void registerSession(String sessionId, UUID userId);
    void unregisterSession(String sessionId);
    void broadcastToAll(Map<String, Object> notification);
    void sendToUser(UUID userId, Map<String, Object> notification);
    Map<String, UUID> getActiveSessions();
}
package com.sm.oms.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.security.SecurityRequirement;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.sm.oms.audit.Auditable;
import com.sm.oms.domain.entity.enums.AuditActionType;
import com.sm.oms.service.NotificationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Slf4j
@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
@ConditionalOnProperty(name = "app.websocket.enabled", havingValue = "true", matchIfMissing = false)
@SecurityRequirement(name = "bearerAuth")
@Tag(name = "Notifications", description = "WebSocket notification management")
public class NotificationController {

    private final NotificationService notificationService;

    @MessageMapping("/connect")
    public void handleConnect(StompHeaderAccessor accessor, Authentication authentication) {
        String sessionId = accessor.getSessionId();
        UUID userId = UUID.fromString(authentication.getName());
        
        notificationService.registerSession(sessionId, userId);
        log.info("User {} connected via WebSocket with session {}", userId, sessionId);
    }

    @MessageMapping("/disconnect")
    public void handleDisconnect(StompHeaderAccessor accessor) {
        String sessionId = accessor.getSessionId();
        notificationService.unregisterSession(sessionId);
        log.info("WebSocket session disconnected: {}", sessionId);
    }

    @PostMapping("/broadcast")
    @PreAuthorize("hasRole('ADMIN')")
    @Auditable(value = AuditActionType.CREATE, entityType = "Notification")
    @Operation(summary = "Broadcast notification", description = "Send notification to all connected users")
    public ResponseEntity<Map<String, String>> broadcastNotification(
            @RequestBody Map<String, Object> notification) {
        
        log.info("Broadcasting notification to all users");
        notificationService.broadcastToAll(notification);
        
        return ResponseEntity.ok(Map.of(
            "message", "Notification broadcasted successfully"
        ));
    }

    @PostMapping("/send/{userId}")
    @PreAuthorize("hasRole('ADMIN')")
    @Auditable(value = AuditActionType.CREATE, entityType = "Notification", entityIdParam = "#userId")
    @Operation(summary = "Send notification to user", description = "Send notification to a specific user")
    public ResponseEntity<Map<String, String>> sendToUser(
            @PathVariable UUID userId,
            @RequestBody Map<String, Object> notification) {
        
        log.info("Sending notification to user: {}", userId);
        notificationService.sendToUser(userId, notification);
        
        return ResponseEntity.ok(Map.of(
            "message", "Notification sent successfully",
            "userId", userId.toString()
        ));
    }

    @GetMapping("/sessions")
    @PreAuthorize("hasRole('ADMIN')")
    @Operation(summary = "Get active sessions", description = "Get all active WebSocket sessions")
    public ResponseEntity<Map<String, Object>> getActiveSessions() {
        Map<String, UUID> sessions = notificationService.getActiveSessions();
        
        return ResponseEntity.ok(Map.of(
            "totalSessions", sessions.size(),
            "sessions", sessions
        ));
    }
}

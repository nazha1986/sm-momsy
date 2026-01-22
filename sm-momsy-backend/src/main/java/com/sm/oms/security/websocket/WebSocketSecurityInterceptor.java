package com.sm.oms.security.websocket;

import com.sm.oms.domain.entity.User;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class WebSocketSecurityInterceptor implements ChannelInterceptor {

    @Override
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        
        if (accessor == null) {
            return null;
        }

        StompCommand command = accessor.getCommand();
        
        if (command == StompCommand.CONNECT || command == StompCommand.SUBSCRIBE) {
            Authentication authentication = (Authentication) accessor.getUser();
            
            if (authentication == null || !authentication.isAuthenticated()) {
                log.warn("Unauthorized WebSocket connection attempt");
                throw new AccessDeniedException("User is not authenticated for WebSocket connection");
            }

            // Additional authorization checks
            if (!isAuthorized(authentication, accessor)) {
                log.warn("Unauthorized WebSocket access attempt by user: {}", 
                        authentication.getName());
                throw new AccessDeniedException("User is not authorized to perform this action");
            }
            
            log.debug("WebSocket connection authorized for user: {}", authentication.getName());
        } else if (command == StompCommand.DISCONNECT) {
            log.debug("WebSocket disconnection for session: {}", accessor.getSessionId());
        }

        return message;
    }

    private boolean isAuthorized(Authentication authentication, StompHeaderAccessor accessor) {
        // Check if user is active and not locked
        Object principal = authentication.getPrincipal();
        
        if (principal instanceof User) {
            User user = (User) principal;
            return user.isActive();
        }
        
        return authentication.isAuthenticated();
    }
}
package com.sm.oms.config;

import com.sm.oms.security.websocket.WebSocketSecurityInterceptor;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.messaging.simp.config.ChannelRegistration;
import org.springframework.messaging.simp.config.MessageBrokerRegistry;
import org.springframework.web.socket.config.annotation.EnableWebSocketMessageBroker;
import org.springframework.web.socket.config.annotation.StompEndpointRegistry;
import org.springframework.web.socket.config.annotation.WebSocketMessageBrokerConfigurer;

@Configuration
@ConditionalOnProperty(name = "app.websocket.enabled", havingValue = "true", matchIfMissing = false)
@EnableWebSocketMessageBroker
@RequiredArgsConstructor
public class WebSocketConfiguration implements WebSocketMessageBrokerConfigurer {

    private final ApplicationProperties applicationProperties;
    private final WebSocketSecurityInterceptor webSocketSecurityInterceptor;

    @Override
    public void configureMessageBroker(MessageBrokerRegistry registry) {
        ApplicationProperties.WebSocketConfig ws = applicationProperties.getWebsocket();
        
        // Enable simple broker for pub/sub messaging
        registry.enableSimpleBroker(ws.getTopic().getName());
        
        // Set prefix for messages bound for @MessageMapping methods
        registry.setApplicationDestinationPrefixes(ws.getPrefix());
        
        // Set prefix for user-specific messages
        registry.setUserDestinationPrefix(ws.getTopic().getUserPrefix());
    }

    @Override
    public void registerStompEndpoints(StompEndpointRegistry registry) {
        ApplicationProperties.WebSocketConfig ws = applicationProperties.getWebsocket();
        
        registry.addEndpoint(ws.getEndpoint())
                .setAllowedOrigins(
                    applicationProperties.getDeploy().getAllowedOrigins().toArray(new String[0])
                )
                .withSockJS();
    }

    @Override
    public void configureClientInboundChannel(ChannelRegistration registration) {
        registration.interceptors(webSocketSecurityInterceptor);
    }
}
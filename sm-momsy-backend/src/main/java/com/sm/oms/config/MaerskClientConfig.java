// MaerskClientConfig.java
package com.sm.oms.config;

import java.util.Base64;

import org.springframework.cache.annotation.Cacheable;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

import com.sm.oms.client.maersk.api.EventsApi;
import com.sm.oms.client.maersk.invoker.ApiClient;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Configuration
@RequiredArgsConstructor
public class MaerskClientConfig {
    
    private final CarrierIntegrationProperties properties;
       
    @Bean(name = "maerskApiClient")
    public ApiClient maerskApiClient() {
        CarrierIntegrationProperties.MaerskConfig config = properties.getMaersk();
        
        // Build RestClient con timeout e headers
        RestClient restClient = RestClient.builder()
            .baseUrl(config.getApi().getBaseUrl())
            .defaultHeader("Consumer-Key", config.getApi().getConsumerKey())
            .defaultHeader("Accept", "application/json")
            .build();
        
        ApiClient apiClient = new ApiClient(restClient);
        apiClient.setBasePath(config.getApi().getBaseUrl());
        
        // Configura autenticazione API Key
        apiClient.setApiKey(config.getApi().getConsumerKey());
        
        log.info("Maersk API Client configured with base URL: {}", config.getApi().getBaseUrl());
        
        return apiClient;
    }
    
    @Bean(name = "maerskEventsApi")
    public EventsApi maerskEventsApi(ApiClient maerskApiClient) {
        return new EventsApi(maerskApiClient);
    }
    
    /**
     * Get OAuth Bearer Token (cached per 50 minuti)
     */
    @Cacheable(value = "maersk_oauth_tokens", key = "'bearer_token'")
    public String getOAuthToken() {
        CarrierIntegrationProperties.MaerskConfig config = properties.getMaersk();
        
        try {
            String credentials = config.getApi().getConsumerKey() + ":" + config.getApi().getConsumerSecret();
            String encodedCredentials = Base64.getEncoder().encodeToString(credentials.getBytes());
            
            RestClient oauthClient = RestClient.builder()
                .baseUrl(config.getOauth().getTokenUrl())
                .defaultHeader("Authorization", "Basic " + encodedCredentials)
                .defaultHeader("Content-Type", "application/x-www-form-urlencoded")
                .build();
            
            String requestBody = "grant_type=" + config.getOauth().getGrantType() + 
                               "&scope=" + config.getOauth().getScope();
            
            // Call OAuth token endpoint
            OAuthTokenResponse response = oauthClient.post()
                .body(requestBody)
                .retrieve()
                .body(OAuthTokenResponse.class);
            
            log.info("Successfully obtained Maersk OAuth token");
            return response.getAccessToken();
            
        } catch (Exception ex) {
            log.error("Failed to obtain Maersk OAuth token", ex);
            throw new RuntimeException("OAuth authentication failed", ex);
        }
    }
    
    @lombok.Data
    private static class OAuthTokenResponse {
        private String access_token;
        private String token_type;
        private Integer expires_in;
        
        public String getAccessToken() {
            return access_token;
        }
    }
}
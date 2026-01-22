// MscClientConfig.java
package com.sm.oms.config;

import com.sm.oms.client.msc.invoker.ApiClient;
import com.sm.oms.client.msc.api.EventsApi;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

@Slf4j
@Configuration
@RequiredArgsConstructor
public class MscClientConfig {

    private final CarrierIntegrationProperties properties;

    @Bean(name = "mscApiClient")
    public ApiClient mscApiClient() {
        CarrierIntegrationProperties.MscConfig config = properties.getMsc();

        // Build RestClient con timeout e headers
        RestClient restClient = RestClient.builder()
                .baseUrl(config.getApi().getBaseUrl())
                .defaultHeader("Ocp-Apim-Subscription-Key", config.getApi().getApiKey())
                .defaultHeader("Accept", "application/json")
                .build();

        ApiClient apiClient = new ApiClient(restClient);
        apiClient.setBasePath(config.getApi().getBaseUrl());

        // Configura autenticazione API Key
        apiClient.setApiKey(config.getApi().getApiKey());

        log.info("MSC API Client configured with base URL: {}", config.getApi().getBaseUrl());
        return apiClient;
    }

    @Bean(name = "mscEventsApi")
    public EventsApi mscEventsApi(ApiClient mscApiClient) {
        return new EventsApi(mscApiClient);
    }
}
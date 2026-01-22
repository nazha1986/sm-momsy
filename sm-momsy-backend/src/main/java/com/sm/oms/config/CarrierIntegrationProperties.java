// CarrierIntegrationProperties.java - UPDATED
package com.sm.oms.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;
import java.time.Duration;

@Configuration
@ConfigurationProperties(prefix = "carriers")
@Getter
@Setter
public class CarrierIntegrationProperties {
    
    private IntegrationConfig integration = new IntegrationConfig();
    
    private MaerskConfig maersk = new MaerskConfig();
    private MscConfig msc = new MscConfig();
    private CmaCgmConfig cmacgm = new CmaCgmConfig();
    
    @Getter
    @Setter
    public static class IntegrationConfig {
        private Boolean enabled = false;
        private Boolean useMockInDev = true;
        private Boolean fetchOnRefresh = false; // ✅ NEW: Control manual refresh behavior
    }
    
    @Getter
    @Setter
    public static class MaerskConfig {
        private Boolean enabled = false;
        private ApiConfig api = new ApiConfig();
        private PollingConfig polling = new PollingConfig();
        private OAuthConfig oauth = new OAuthConfig();
    }

    @Getter
    @Setter
    public static class MscConfig {
        private Boolean enabled = false;
        private ApiConfig api = new ApiConfig();
        private PollingConfig polling = new PollingConfig();
    }

    @Getter
    @Setter
    public static class CmaCgmConfig {
        private Boolean enabled = false;
        private ApiConfig api = new ApiConfig();
        private PollingConfig polling = new PollingConfig();
    }

    @Getter
    @Setter
    public static class ApiConfig {
        private String baseUrl;
        private String consumerKey;
        private String consumerSecret;
        private String apiKey;
        private Integer timeout = 30000;
        private Integer maxRetry = 3;
        private RateLimitConfig rateLimit = new RateLimitConfig();
    }

    @Getter
    @Setter
    public static class RateLimitConfig {
        private Integer requestsPerMinute;
        private Integer requestsPerHour;
    }

    @Getter
    @Setter
    public static class PollingConfig {
        private Integer defaultFrequencyHours;
        private Integer minFrequencyHours;
        private Integer maxFrequencyHours;
    }

    @Getter
    @Setter
    public static class OAuthConfig {
        private String tokenUrl;
        private String grantType = "client_credentials";
        private String scope;
        private Duration tokenCacheDuration = Duration.ofMinutes(50);
    }
}
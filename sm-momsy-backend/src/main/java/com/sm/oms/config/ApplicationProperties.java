package com.sm.oms.config;

import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@NoArgsConstructor
@Getter
@Setter
@Configuration
@EnableConfigurationProperties
@ConfigurationProperties(prefix = "app")
public class ApplicationProperties {

    private String name;
    private String version;
    private String description;
    private String frontendUrl;
    private Deploy deploy = new Deploy();
    private Security security = new Security();
    private RedisConfig redis = new RedisConfig();
    private WebSocketConfig websocket = new WebSocketConfig();
    private AuditConfig audit = new AuditConfig();

    @NoArgsConstructor
    @Getter
    @Setter
    public static class Deploy {
        private String profile;
        private boolean sendEmailsEnabled = true;
        private boolean sendSmsEnabled = false;
        private boolean sendWhatsappEnabled = false;
        private boolean devMode = false;
        private boolean csrfDisable = false;
        private boolean corsDisable = false;
        private List<String> allowedOrigins = new ArrayList<>();
    }

    @NoArgsConstructor
    @Getter
    @Setter
    public static class Security {
        private UUID systemAdminUUID;
        private int maxLoginAttempts = 5;
        private int lockoutDurationMinutes = 15;
        private int passwordResetTokenValidityHours = 1;
        private AdminReset adminReset = new AdminReset();
        
        @NoArgsConstructor
        @Getter
        @Setter
        public static class AdminReset {
            private int tokenValidityHours = 24;
            private int maxResetsPerHour = 10;
            private boolean notificationEnabled = true;
            private String frontendResetUrl = "http://localhost:4200/auth/reset-password";
        }
    }

    @NoArgsConstructor
    @Getter
    @Setter
    public static class RedisConfig {
        private String keyPrefix = "SM_OMS:";
        private Duration defaultTtl = Duration.ofMinutes(10);
        private List<CacheConfig> caches = new ArrayList<>();

        @NoArgsConstructor
        @Getter
        @Setter
        public static class CacheConfig {
            private String name;
            private Duration ttl;
        }
    }

    @NoArgsConstructor
    @Getter
    @Setter
    public static class WebSocketConfig {
        private boolean enabled = false;
        private String prefix = "/ws";
        private String endpoint = "/notifications";
        private Topic topic = new Topic();
        private Heartbeat heartbeat = new Heartbeat();

        @NoArgsConstructor
        @Getter
        @Setter
        public static class Topic {
            private String name = "/topic";
            private String userPrefix = "/user";
            private String notificationPath = "/notifications";
        }

        @NoArgsConstructor
        @Getter
        @Setter
        public static class Heartbeat {
            private boolean enabled = true;
            private long interval = 30000;
        }
    }

    @NoArgsConstructor
    @Getter
    @Setter
    public static class AuditConfig {
        private boolean enabled = true;
        private boolean includeRequestDetails = true;
        private boolean includeOldValues = true;
        private boolean includeNewValues = true;
        private boolean async = true;
    }
}
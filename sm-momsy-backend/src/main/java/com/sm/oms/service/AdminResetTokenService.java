package com.sm.oms.service;

import com.sm.oms.config.ApplicationProperties;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

@Slf4j
@Service
@RequiredArgsConstructor
public class AdminResetTokenService {

    private final RedisTemplate<String, Object> redisTemplate;
    private final ApplicationProperties applicationProperties;

    private static final String ADMIN_RESET_TOKEN_PREFIX = "admin_reset_token:";
    private static final String ADMIN_RESET_RATE_LIMIT_PREFIX = "admin_reset_rate_limit:";

    /**
     * Store admin reset token in Redis
     * @param token Reset token
     * @param userId User ID this token is for
     * @param requestedByAdminId Admin who requested the reset
     */
    public void storeResetToken(String token, UUID userId, UUID requestedByAdminId) {
        String key = applicationProperties.getRedis().getKeyPrefix() 
                + ADMIN_RESET_TOKEN_PREFIX + token;
        
        // Store token data
        AdminResetTokenData tokenData = new AdminResetTokenData(
            userId.toString(),
            requestedByAdminId.toString(),
            System.currentTimeMillis()
        );
        
        Duration ttl = Duration.ofHours(
            applicationProperties.getSecurity().getAdminReset().getTokenValidityHours()
        );
        
        redisTemplate.opsForValue().set(key, tokenData, ttl);
        log.info("Stored admin reset token for user {} requested by admin {}", userId, requestedByAdminId);
    }

    /**
     * Validate and consume reset token
     * @param token Reset token
     * @return User ID if valid, null if invalid/expired
     */
    public UUID validateAndConsumeToken(String token) {
        String key = applicationProperties.getRedis().getKeyPrefix() 
                + ADMIN_RESET_TOKEN_PREFIX + token;
        
        Object data = redisTemplate.opsForValue().get(key);
        
        if (data == null) {
            log.warn("Invalid or expired admin reset token: {}", token);
            return null;
        }
        
        // Delete token (single use)
        redisTemplate.delete(key);
        
        if (data instanceof AdminResetTokenData tokenData) {
            log.info("Admin reset token validated and consumed for user: {}", tokenData.userId);
            return UUID.fromString(tokenData.userId);
        }
        
        return null;
    }

    /**
     * Check if admin has exceeded reset rate limit
     * @param adminId Admin user ID
     * @return true if within limit, false if exceeded
     */
    public boolean checkRateLimit(UUID adminId) {
        String key = applicationProperties.getRedis().getKeyPrefix() 
                + ADMIN_RESET_RATE_LIMIT_PREFIX + adminId;
        
        Integer count = (Integer) redisTemplate.opsForValue().get(key);
        
        int maxResets = applicationProperties.getSecurity()
                .getAdminReset().getMaxResetsPerHour();
        
        if (count == null) {
            // First reset in this hour
            redisTemplate.opsForValue().set(key, 1, Duration.ofHours(1));
            return true;
        }
        
        if (count >= maxResets) {
            log.warn("Admin {} exceeded reset rate limit ({}/hour)", adminId, maxResets);
            return false;
        }
        
        // Increment counter
        redisTemplate.opsForValue().increment(key);
        return true;
    }

    /**
     * Get remaining resets for admin in current hour
     * @param adminId Admin user ID
     * @return Number of remaining resets
     */
    public int getRemainingResets(UUID adminId) {
        String key = applicationProperties.getRedis().getKeyPrefix() 
                + ADMIN_RESET_RATE_LIMIT_PREFIX + adminId;
        
        Integer count = (Integer) redisTemplate.opsForValue().get(key);
        int maxResets = applicationProperties.getSecurity()
                .getAdminReset().getMaxResetsPerHour();
        
        if (count == null) {
            return maxResets;
        }
        
        return Math.max(0, maxResets - count);
    }

    /**
     * Inner class for token data
     */
    public static class AdminResetTokenData {
        public String userId;
        public String requestedByAdminId;
        public long timestamp;

        public AdminResetTokenData() {}

        public AdminResetTokenData(String userId, String requestedByAdminId, long timestamp) {
            this.userId = userId;
            this.requestedByAdminId = requestedByAdminId;
            this.timestamp = timestamp;
        }
    }
}
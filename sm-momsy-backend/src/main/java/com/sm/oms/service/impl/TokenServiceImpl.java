package com.sm.oms.service.impl;

import com.sm.oms.config.ApplicationProperties;
import com.sm.oms.service.TokenService;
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
public class TokenServiceImpl implements TokenService {

    private final RedisTemplate<String, Object> redisTemplate;
    private final ApplicationProperties applicationProperties;

    private static final String ACCESS_TOKEN_PREFIX = "access_token:";
    private static final String REFRESH_TOKEN_PREFIX = "refresh_token:";
    private static final String BLACKLIST_PREFIX = "blacklist:";
    private static final String USER_TOKENS_PREFIX = "user_tokens:";

    @Override
    public void storeAccessToken(UUID userId, String token, Duration expiration) {
        String key = new StringBuilder().append(applicationProperties.getRedis().getKeyPrefix()).append(ACCESS_TOKEN_PREFIX).append(token).toString();
        redisTemplate.opsForValue().set(key, userId.toString(), expiration);
        
        // Store user's active tokens
        String userKey = new StringBuilder().append(applicationProperties.getRedis().getKeyPrefix()).append(USER_TOKENS_PREFIX).append(userId).toString();
        redisTemplate.opsForSet().add(userKey, token);
        redisTemplate.expire(userKey, expiration);
        
        log.debug("Stored access token for user: {}", userId);
    }

    @Override
    public void storeRefreshToken(UUID userId, String token, Duration expiration) {
        String key = new StringBuilder().append(applicationProperties.getRedis().getKeyPrefix()).append(REFRESH_TOKEN_PREFIX).append(token).toString();
        redisTemplate.opsForValue().set(key, userId.toString(), expiration);
        
        log.debug("Stored refresh token for user: {}", userId);
    }

    @Override
    public void blacklistToken(String token) {
        String key = new StringBuilder().append(applicationProperties.getRedis().getKeyPrefix()).append(BLACKLIST_PREFIX).append(token).toString();
        // Blacklist for 24 hours (should match or exceed token expiration)
        redisTemplate.opsForValue().set(key, "blacklisted", Duration.ofHours(24));
        
        log.info("Token blacklisted: {}", token);
    }

    @Override
    public boolean isTokenBlacklisted(String token) {
        String key = new StringBuilder().append(applicationProperties.getRedis().getKeyPrefix()).append(BLACKLIST_PREFIX).append(token).toString();
        Boolean exists = redisTemplate.hasKey(key);
        return Boolean.TRUE.equals(exists);
    }

    @Override
    public void removeUserTokens(UUID userId) {
        String userKey = new StringBuilder().append(applicationProperties.getRedis().getKeyPrefix()).append(USER_TOKENS_PREFIX).append(userId).toString();
        var tokens = redisTemplate.opsForSet().members(userKey);
        
        if (tokens != null) {
            for (Object token : tokens) {
                String tokenStr = (String) token;
                // Blacklist all user's tokens
                blacklistToken(tokenStr);
                // Remove from Redis
                redisTemplate.delete(new StringBuilder().append(applicationProperties.getRedis().getKeyPrefix()).append(ACCESS_TOKEN_PREFIX).append(tokenStr).toString());
            }
        }
        
        redisTemplate.delete(userKey);
        log.info("Removed all tokens for user: {}", userId);
    }

    @Override
    public boolean isRefreshTokenValid(String token) {
        String key = new StringBuilder().append(applicationProperties.getRedis().getKeyPrefix()).append(REFRESH_TOKEN_PREFIX).append(token).toString();
        Boolean exists = redisTemplate.hasKey(key);
        return Boolean.TRUE.equals(exists) && !isTokenBlacklisted(token);
    }
}
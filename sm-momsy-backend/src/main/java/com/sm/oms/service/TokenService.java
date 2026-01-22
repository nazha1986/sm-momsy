package com.sm.oms.service;

import java.time.Duration;
import java.util.UUID;

public interface TokenService {
    void storeAccessToken(UUID userId, String token, Duration expiration);
    void storeRefreshToken(UUID userId, String token, Duration expiration);
    void blacklistToken(String token);
    boolean isTokenBlacklisted(String token);
    void removeUserTokens(UUID userId);
    boolean isRefreshTokenValid(String token);
}
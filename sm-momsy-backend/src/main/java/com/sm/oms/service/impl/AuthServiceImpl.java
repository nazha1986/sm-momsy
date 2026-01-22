// src/main/java/com/sm/oms/service/impl/AuthServiceImpl.java
package com.sm.oms.service.impl;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.UUID;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sm.oms.audit.Auditable;
import com.sm.oms.domain.entity.User;
import com.sm.oms.domain.entity.enums.AuditActionType;
import com.sm.oms.domain.entity.enums.AuditCriticality;
import com.sm.oms.domain.entity.enums.AuditResourceType;
import com.sm.oms.domain.repository.UserRepository;
import com.sm.oms.dto.mapper.UserMapper;
import com.sm.oms.dto.request.LoginRequest;
import com.sm.oms.dto.response.AuthResponse;
import com.sm.oms.exception.ErrorCode;
import com.sm.oms.exception.custom.UnauthorizedException;
import com.sm.oms.security.jwt.JwtTokenProvider;
import com.sm.oms.service.AuthService;
import com.sm.oms.service.TokenService;
import com.sm.oms.util.Constants;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class AuthServiceImpl implements AuthService {

    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider tokenProvider;
    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final TokenService tokenService;

    @Override
    @Transactional
    @Auditable(
    	    value = AuditActionType.LOGIN,
    	    resourceType = AuditResourceType.USERS,
    	    criticality = AuditCriticality.MEDIUM,
    	    entityType = "User",
    	    entityIdParam = "#result?.user?.id",
    	    messageTemplate = "User {user} logged in successfully from IP {details}",
    	    detailsParams = {"#ipAddress"},
    	    includeNewValues = false,
    	    skipIf = "#result == null"
    	)
        public AuthResponse login(LoginRequest request, String ipAddress) {
            User user = userRepository.findByEmailIgnoreCase(request.getEmail())
                .orElseThrow(() -> new BadCredentialsException("Invalid credentials"));

            if (user.isLocked()) {
                log.warn("Login attempt for locked account: {}", request.getEmail());
                // Create failed login audit
                createFailedLoginAudit(user.getId(), request.getEmail(), ipAddress, "Account locked");
                throw new LockedException("Account is locked until: " + user.getLockedUntil());
            }

            try {
                Authentication authentication = authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(request.getEmail(), request.getPassword())
                );

                // Reset failed attempts on success
                user.resetFailedAttempts();
                user.setLastLogin(LocalDateTime.now());
                user.setLastLoginIp(ipAddress);
                userRepository.save(user);

                String accessToken = tokenProvider.generateToken(authentication);
                String refreshToken = tokenProvider.generateRefreshToken(user);

                // Store tokens in Redis
                tokenService.storeAccessToken(
                    user.getId(), accessToken, Duration.ofMinutes(Constants.TOKEN_EXPIRATION_MINUTES)
                );
                tokenService.storeRefreshToken(
                    user.getId(), refreshToken, Duration.ofDays(Constants.REFRESH_TOKEN_EXPIRATION_DAYS)
                );

                LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(Constants.TOKEN_EXPIRATION_MINUTES);

                log.info("User logged in successfully: {}", request.getEmail());

                return AuthResponse.builder()
                    .accessToken(accessToken)
                    .refreshToken(refreshToken)
                    .tokenType("Bearer")
                    .expiresAt(expiresAt)
                    .user(userMapper.toResponse(user))
                    .build();

            } catch (BadCredentialsException ex) {
                user.incrementFailedAttempts();
                
                if (user.getFailedAttempts() >= Constants.MAX_LOGIN_ATTEMPTS) {
                    user.lock(Constants.LOCKOUT_DURATION_MINUTES);
                    log.warn("Account locked due to multiple failed attempts: {}", request.getEmail());
                    
                    // Create account locked audit
                    createAccountLockedAudit(user.getId(), request.getEmail(), ipAddress);
                } else {
                    // Create failed login audit
                    createFailedLoginAudit(
                        user.getId(), 
                        request.getEmail(), 
                        ipAddress, 
                        "Invalid credentials"
                    );
                }
                
                userRepository.save(user);
                log.warn("Failed login attempt for user: {}", request.getEmail());
                throw new BadCredentialsException("Invalid credentials");
            }
        }

    @Override
    @Transactional
    public AuthResponse refreshToken(String refreshToken) {
        if (!tokenProvider.validateToken(refreshToken)) {
            throw new UnauthorizedException(ErrorCode.TOKEN_INVALID);
        }

        // Check if refresh token is valid in Redis
        if (!tokenService.isRefreshTokenValid(refreshToken)) {
            throw new UnauthorizedException(ErrorCode.TOKEN_INVALID, "Refresh token has been revoked");
        }

        var userId = tokenProvider.getUserIdFromToken(refreshToken);
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new UnauthorizedException(ErrorCode.USER_NOT_FOUND));

        if (!user.isActive()) {
            throw new UnauthorizedException(ErrorCode.ACCOUNT_DISABLED);
        }

        String newAccessToken = tokenProvider.generateTokenForUser(user);
        String newRefreshToken = tokenProvider.generateRefreshToken(user);
        
        // Store new tokens in Redis
        tokenService.storeAccessToken(
            user.getId(), 
            newAccessToken, 
            Duration.ofMinutes(Constants.TOKEN_EXPIRATION_MINUTES)
        );
        tokenService.storeRefreshToken(
            user.getId(), 
            newRefreshToken, 
            Duration.ofDays(Constants.REFRESH_TOKEN_EXPIRATION_DAYS)
        );

        LocalDateTime expiresAt = LocalDateTime.now().plusMinutes(Constants.TOKEN_EXPIRATION_MINUTES);

        log.info("Token refreshed for user: {}", user.getEmail());

        return AuthResponse.builder()
                .accessToken(newAccessToken)
                .refreshToken(newRefreshToken)
                .tokenType("Bearer")
                .expiresAt(expiresAt)
                .user(userMapper.toResponse(user))
                .build();
    }

    @Override
    @Auditable(
            value = AuditActionType.LOGOUT,
            resourceType = AuditResourceType.USERS,
            criticality = AuditCriticality.LOW,
            entityType = "User",
            messageTemplate = "User {user} logged out"
        )
    public void logout(String token) {
        String jwt = token.startsWith("Bearer ") ? token.substring(7) : token;
        
        // Blacklist the token
        tokenService.blacklistToken(jwt);
        
        // Optionally: Remove all user's tokens
        try {
            UUID userId = tokenProvider.getUserIdFromToken(jwt);
            tokenService.removeUserTokens(userId);
            log.info("User logged out successfully: {}", userId);
        } catch (Exception ex) {
            log.warn("Could not extract user from token during logout", ex);
        }
    }

    @Override
    public void validateToken(String token) {
        if (!tokenProvider.validateToken(token) || tokenService.isTokenBlacklisted(token)) {
            throw new UnauthorizedException(ErrorCode.TOKEN_INVALID);
        }
    }
    
    /**
     * Helper method to create failed login audit manually
     */
    private void createFailedLoginAudit(UUID userId, String email, String ipAddress, String reason) {
        // This would be a direct call to AuditLogRepository
        // Or use ApplicationEventPublisher to publish an audit event
        log.warn("Failed login: userId={}, email={}, ip={}, reason={}", 
            userId, email, ipAddress, reason);
    }

    /**
     * Helper method to create account locked audit manually
     */
    private void createAccountLockedAudit(UUID userId, String email, String ipAddress) {
        log.warn("Account locked: userId={}, email={}, ip={}", userId, email, ipAddress);
    }
}
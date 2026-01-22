package com.sm.oms.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.sm.oms.dto.request.LoginRequest;
import com.sm.oms.dto.response.AuthResponse;
import com.sm.oms.exception.ErrorResponse;
import com.sm.oms.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@Slf4j
@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
@Tag(name = "Authentication", description = "Authentication and authorization endpoints")
public class AuthController {

    private final AuthService authService;

    /**
     * ✅ Login is audited in AuthServiceImpl
     * No @Auditable here to avoid duplicate audit entries
     */
    @PostMapping("/login")
    @Operation(
        summary = "User login",
        description = "Authenticate user with email and password, returns JWT tokens"
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Login successful",
            content = @Content(schema = @Schema(implementation = AuthResponse.class))
        ),
        @ApiResponse(
            responseCode = "401",
            description = "Invalid credentials or account locked",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        ),
        @ApiResponse(
            responseCode = "400",
            description = "Validation error",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<AuthResponse> login(
        @Valid @RequestBody LoginRequest request,
        HttpServletRequest httpRequest
    ) {
        String ipAddress = getClientIpAddress(httpRequest);
        log.info("Login attempt from IP: {} for user: {}", ipAddress, request.getEmail());
        
        AuthResponse response = authService.login(request, ipAddress);
        return ResponseEntity.ok(response);
    }

    /**
     * ✅ Token refresh - No audit needed (too frequent)
     */
    @PostMapping("/refresh")
    @Operation(
        summary = "Refresh access token",
        description = "Get a new access token using a valid refresh token"
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Token refreshed successfully",
            content = @Content(schema = @Schema(implementation = AuthResponse.class))
        ),
        @ApiResponse(
            responseCode = "401",
            description = "Invalid or expired refresh token",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<AuthResponse> refreshToken(
        @RequestHeader("X-Refresh-Token") String refreshToken
    ) {
        log.info("Token refresh attempt");
        AuthResponse response = authService.refreshToken(refreshToken);
        return ResponseEntity.ok(response);
    }

    /**
     * ✅ Logout is audited in AuthServiceImpl
     * No @Auditable here to avoid duplicate audit entries
     */
    @PostMapping("/logout")
    @Operation(
        summary = "User logout",
        description = "Logout user and invalidate tokens (client-side in stateless JWT)"
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Logout successful"
        )
    })
    public ResponseEntity<Void> logout(
        @RequestHeader("Authorization") String token
    ) {
        log.info("Logout request received");
        authService.logout(token);
        return ResponseEntity.ok().build();
    }

    /**
     * ✅ Token validation - No audit needed (too frequent)
     */
    @GetMapping("/validate")
    @Operation(
        summary = "Validate token",
        description = "Check if the provided token is valid"
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Token is valid"
        ),
        @ApiResponse(
            responseCode = "401",
            description = "Token is invalid or expired",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<Void> validateToken(
        @RequestHeader("Authorization") String token
    ) {
        authService.validateToken(token.substring(7));
        return ResponseEntity.ok().build();
    }

    private String getClientIpAddress(HttpServletRequest request) {
        String xForwardedFor = request.getHeader("X-Forwarded-For");
        if (xForwardedFor != null && !xForwardedFor.isEmpty()) {
            return xForwardedFor.split(",")[0].trim();
        }

        String xRealIp = request.getHeader("X-Real-IP");
        if (xRealIp != null && !xRealIp.isEmpty()) {
            return xRealIp;
        }

        return request.getRemoteAddr();
    }
}
package com.sm.oms.controller;

import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.media.Content;
import io.swagger.v3.oas.annotations.media.Schema;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import com.sm.oms.dto.request.AdminResetPasswordRequest;
import com.sm.oms.dto.request.ForgotPasswordRequest;
import com.sm.oms.dto.request.ResetPasswordRequest;
import com.sm.oms.dto.request.VerifyOtpRequest;
import com.sm.oms.dto.response.ForgotPasswordResponse;
import com.sm.oms.dto.response.ResetPasswordResponse;
import com.sm.oms.dto.response.VerifyOtpResponse;
import com.sm.oms.exception.ErrorResponse;
import com.sm.oms.service.PasswordRecoveryService;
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
@Tag(name = "Password Recovery", description = "Password recovery with OTP verification")
public class PasswordRecoveryController {

    private final PasswordRecoveryService passwordRecoveryService;

    /**
     * ✅ Audit is done in PasswordRecoveryServiceImpl.requestPasswordReset()
     * No @Auditable here to avoid duplicate
     */
    @PostMapping("/forgot-password")
    @Operation(
        summary = "Request password reset",
        description = "Sends a 6-digit OTP code to the user's email. Valid for 10 minutes. Rate limited to 3 requests per 15 minutes."
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "OTP sent successfully",
            content = @Content(schema = @Schema(implementation = ForgotPasswordResponse.class))
        ),
        @ApiResponse(
            responseCode = "404",
            description = "User not found",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        ),
        @ApiResponse(
            responseCode = "429",
            description = "Rate limit exceeded",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<ForgotPasswordResponse> forgotPassword(
        @Valid @RequestBody ForgotPasswordRequest request,
        HttpServletRequest httpRequest
    ) {
        String ipAddress = getClientIpAddress(httpRequest);
        log.info("Password reset requested from IP: {} for email: {}", ipAddress, request.getEmail());

        ForgotPasswordResponse response = passwordRecoveryService.requestPasswordReset(request, ipAddress);
        return ResponseEntity.ok(response);
    }

    /**
     * ✅ Audit is done in PasswordRecoveryServiceImpl.verifyOtp()
     * No @Auditable here to avoid duplicate
     */
    @PostMapping("/verify-otp")
    @Operation(
        summary = "Verify OTP code",
        description = "Validates the 6-digit OTP code and returns a temporary reset token. Maximum 5 attempts allowed."
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "OTP verified successfully",
            content = @Content(schema = @Schema(implementation = VerifyOtpResponse.class))
        ),
        @ApiResponse(
            responseCode = "400",
            description = "Invalid OTP or max attempts exceeded",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        ),
        @ApiResponse(
            responseCode = "404",
            description = "No pending OTP request found",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<VerifyOtpResponse> verifyOtp(
        @Valid @RequestBody VerifyOtpRequest request,
        HttpServletRequest httpRequest
    ) {
        String ipAddress = getClientIpAddress(httpRequest);
        log.info("OTP verification from IP: {} for email: {}", ipAddress, request.getEmail());

        VerifyOtpResponse response = passwordRecoveryService.verifyOtp(request, ipAddress);
        return ResponseEntity.ok(response);
    }

    /**
     * ✅ Audit is done in PasswordRecoveryServiceImpl.resetPassword()
     * No @Auditable here to avoid duplicate
     */
    @PostMapping("/reset-password")
    @Operation(
        summary = "Reset password from OTP",
        description = "Resets the user's password using the validated reset token from OTP verification. Token is single-use and valid for 15 minutes."
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Password reset successfully",
            content = @Content(schema = @Schema(implementation = ResetPasswordResponse.class))
        ),
        @ApiResponse(
            responseCode = "400",
            description = "Invalid or expired reset token",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        ),
        @ApiResponse(
            responseCode = "404",
            description = "User not found",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<ResetPasswordResponse> resetPasswordFromOtp(
        @Valid @RequestBody ResetPasswordRequest request,
        HttpServletRequest httpRequest
    ) {
        String ipAddress = getClientIpAddress(httpRequest);
        log.info("Password reset attempt from IP: {}", ipAddress);

        ResetPasswordResponse response = passwordRecoveryService.resetPassword(request, ipAddress);
        return ResponseEntity.ok(response);
    }

    /**
     * ✅ Audit is done in PasswordRecoveryServiceImpl.resendOtp()
     * No @Auditable here to avoid duplicate
     */
    @PostMapping("/resend-otp")
    @Operation(
        summary = "Resend OTP code",
        description = "Resends the OTP code to the user's email. Same rate limiting applies as forgot-password."
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "OTP resent successfully",
            content = @Content(schema = @Schema(implementation = ForgotPasswordResponse.class))
        ),
        @ApiResponse(
            responseCode = "404",
            description = "User not found",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        ),
        @ApiResponse(
            responseCode = "429",
            description = "Rate limit exceeded",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<ForgotPasswordResponse> resendOtp(
        @RequestBody ForgotPasswordRequest request,
        HttpServletRequest httpRequest
    ) {
        String ipAddress = getClientIpAddress(httpRequest);
        log.info("OTP resend requested from IP: {} for email: {}", ipAddress, request.getEmail());

        ForgotPasswordResponse response = passwordRecoveryService.resendOtp(request.getEmail(), ipAddress);
        return ResponseEntity.ok(response);
    }

    /**
     * ✅ Audit is done in PasswordRecoveryServiceImpl.resetPasswordWithAdminToken()
     * No @Auditable here to avoid duplicate
     */
    @PostMapping("/admin-reset-password")
    @Operation(
        summary = "Reset password with admin token",
        description = "Resets password using the token sent by admin via email. Token is valid for 24 hours and single-use."
    )
    @ApiResponses({
        @ApiResponse(
            responseCode = "200",
            description = "Password reset successfully",
            content = @Content(schema = @Schema(implementation = ResetPasswordResponse.class))
        ),
        @ApiResponse(
            responseCode = "400",
            description = "Invalid or expired token",
            content = @Content(schema = @Schema(implementation = ErrorResponse.class))
        )
    })
    public ResponseEntity<ResetPasswordResponse> adminResetPassword(
        @Valid @RequestBody AdminResetPasswordRequest request,
        HttpServletRequest httpRequest
    ) {
        String ipAddress = getClientIpAddress(httpRequest);
        log.info("Admin-initiated password reset attempt from IP: {}", ipAddress);

        ResetPasswordResponse response = passwordRecoveryService.resetPasswordWithAdminToken(request, ipAddress);
        return ResponseEntity.ok(response);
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
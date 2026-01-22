// src/main/java/com/sm/oms/service/impl/PasswordRecoveryServiceImpl.java
package com.sm.oms.service.impl;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Map;
import java.util.UUID;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.sm.oms.audit.Auditable;
import com.sm.oms.domain.entity.PasswordResetToken;
import com.sm.oms.domain.entity.User;
import com.sm.oms.domain.entity.enums.AuditActionType;
import com.sm.oms.domain.entity.enums.AuditCriticality;
import com.sm.oms.domain.entity.enums.AuditResourceType;
import com.sm.oms.domain.repository.PasswordResetTokenRepository;
import com.sm.oms.domain.repository.UserRepository;
import com.sm.oms.dto.request.AdminResetPasswordRequest;
import com.sm.oms.dto.request.ForgotPasswordRequest;
import com.sm.oms.dto.request.ResetPasswordRequest;
import com.sm.oms.dto.request.VerifyOtpRequest;
import com.sm.oms.dto.response.ForgotPasswordResponse;
import com.sm.oms.dto.response.ResetPasswordResponse;
import com.sm.oms.dto.response.VerifyOtpResponse;
import com.sm.oms.exception.ErrorCode;
import com.sm.oms.exception.custom.ResourceNotFoundException;
import com.sm.oms.exception.custom.ValidationException;
import com.sm.oms.service.AdminResetTokenService;
import com.sm.oms.service.EmailService;
import com.sm.oms.service.PasswordRecoveryService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class PasswordRecoveryServiceImpl implements PasswordRecoveryService {

	private final UserRepository userRepository;
	private final PasswordResetTokenRepository passwordResetTokenRepository;
	private final EmailService emailService;
	private final PasswordEncoder passwordEncoder;
	private final AdminResetTokenService adminResetTokenService;

	private static final int OTP_LENGTH = 6;
	private static final int OTP_EXPIRATION_MINUTES = 5;
	private static final int RESET_TOKEN_EXPIRATION_MINUTES = 15;
	private static final int MAX_ATTEMPTS_PER_15_MINUTES = 3;
	private static final int MAX_OTP_VERIFICATION_ATTEMPTS = 5;
	private static final SecureRandom RANDOM = new SecureRandom();

	@Override
	@Transactional
    @Auditable(
            value = AuditActionType.PASSWORD_RESET,
            resourceType = AuditResourceType.USERS,
            criticality = AuditCriticality.HIGH,
            entityType = "PasswordResetRequest",
            messageTemplate = "Password reset OTP requested for {details}",
            detailsParams = {"#request.email"},
            includeNewValues = false
        )
	public ForgotPasswordResponse requestPasswordReset(ForgotPasswordRequest request, String ipAddress) {
		String email = request.getEmail().toLowerCase().trim();

		log.info("Password reset requested for email: {}", email);

		// Check if user exists
		User user = userRepository.findByEmailIgnoreCase(email)
				.orElseThrow(() -> new ResourceNotFoundException(ErrorCode.USER_NOT_FOUND,
						"If this email exists in our system, you will receive a password reset code"));

		// Check rate limiting
		checkRateLimit(email);

		// Invalidate any existing tokens for this email
		passwordResetTokenRepository.invalidateAllTokensForEmail(email);

		// Generate OTP
		String otp = generateOtp();
		String otpHash = passwordEncoder.encode(otp);
		log.debug("OTP CODE GENERATED {}",otp);
		// Create and save token
		PasswordResetToken token = new PasswordResetToken();
		token.setEmail(email);
		token.setOtpHash(otpHash);
		token.setIpAddress(ipAddress);
		token.setExpiresAt(LocalDateTime.now().plusMinutes(OTP_EXPIRATION_MINUTES));

		passwordResetTokenRepository.save(token);

		// Send OTP email
		emailService.sendOtpEmail(email, user.getFullName(), otp, OTP_EXPIRATION_MINUTES);

		log.info("OTP sent to email: {}", email);

		return ForgotPasswordResponse.builder().success(true)
				.message("OTP code sent to your email. Valid for " + OTP_EXPIRATION_MINUTES + " minutes.")
				.expiresIn(OTP_EXPIRATION_MINUTES * 60).build();
	}

	@Override
	@Transactional
    @Auditable(
            value = AuditActionType.PASSWORD_RESET,
            resourceType = AuditResourceType.USERS,
            criticality = AuditCriticality.HIGH,
            entityType = "OTPVerification",
            messageTemplate = "OTP verified successfully for {details}",
            detailsParams = {"#request.email"},
            includeNewValues = false,
            skipIf = "#result == null"
        )	public VerifyOtpResponse verifyOtp(VerifyOtpRequest request, String ipAddress) {
		String email = request.getEmail().toLowerCase().trim();
		String otp = request.getOtp();

		log.info("OTP verification attempt for email: {}", email);

		// Find pending token
		PasswordResetToken token = passwordResetTokenRepository.findByEmailAndOtpVerifiedFalseAndUsedFalse(email)
				.orElseThrow(() -> new ValidationException(ErrorCode.INVALID_USER_DATA,
						Map.of("otp", "No pending OTP request found or OTP has expired")));

		// Check if token is expired
		if (token.isExpired()) {
			log.warn("OTP expired for email: {}", email);
			throw new ValidationException(ErrorCode.TOKEN_EXPIRED,
					Map.of("otp", "OTP code has expired. Please request a new one."));
		}

		// Check max attempts
		if (token.getAttempts() >= MAX_OTP_VERIFICATION_ATTEMPTS) {
			log.warn("Max OTP verification attempts exceeded for email: {}", email);
			throw new ValidationException(ErrorCode.INVALID_USER_DATA,
					Map.of("otp", "Maximum verification attempts exceeded. Please request a new OTP."));
		}

		// Increment attempts
		token.incrementAttempts();
		passwordResetTokenRepository.save(token);

		// Verify OTP
		if (!passwordEncoder.matches(otp, token.getOtpHash())) {
			log.warn("Invalid OTP for email: {}. Attempts: {}", email, token.getAttempts());

			int remainingAttempts = MAX_OTP_VERIFICATION_ATTEMPTS - token.getAttempts();
			throw new ValidationException(ErrorCode.INVALID_USER_DATA,
					Map.of("otp", "Invalid OTP code. " + remainingAttempts + " attempts remaining."));
		}

		// Generate reset token
		String resetToken = UUID.randomUUID().toString();
		token.setResetToken(resetToken);
		token.markAsVerified();
		token.setExpiresAt(LocalDateTime.now().plusMinutes(RESET_TOKEN_EXPIRATION_MINUTES));

		passwordResetTokenRepository.save(token);

		log.info("OTP verified successfully for email: {}", email);

		return VerifyOtpResponse.builder().success(true)
				.message("OTP verified successfully. You can now reset your password.").resetToken(resetToken)
				.expiresIn(RESET_TOKEN_EXPIRATION_MINUTES * 60).build();
	}

	@Override
	@Transactional
	   @Auditable(
		        value = AuditActionType.PASSWORD_RESET,
		        resourceType = AuditResourceType.USERS,
		        criticality = AuditCriticality.CRITICAL,
		        entityType = "User",
		        messageTemplate = "Password reset completed via OTP for email {details}",
		        detailsParams = {"#result != null ? 'SUCCESS' : 'FAILED'"},
		        includeOldValues = false,
		        includeNewValues = false
		    )
	public ResetPasswordResponse resetPassword(ResetPasswordRequest request, String ipAddress) {
		String resetToken = request.getResetToken();
		String newPassword = request.getNewPassword();

		log.info("Password reset attempt with token");

		// Find and validate token
		PasswordResetToken token = passwordResetTokenRepository.findByResetTokenAndUsedFalse(resetToken)
				.orElseThrow(() -> new ValidationException(ErrorCode.TOKEN_INVALID,
						Map.of("resetToken", "Invalid or expired reset token")));

		// Check if token is valid
		if (!token.isValid()) {
			log.warn("Invalid reset token used");
			throw new ValidationException(ErrorCode.TOKEN_INVALID,
					Map.of("resetToken", "Reset token is invalid or has expired"));
		}

		// Find user
		User user = userRepository.findByEmailIgnoreCase(token.getEmail())
				.orElseThrow(() -> new ResourceNotFoundException(ErrorCode.USER_NOT_FOUND, "User not found"));

		// Store user ID in a way that AuditAspect can access
		// Aggiungiamo il campo entityId manualmente
		UUID userId = user.getId();

		// Update password
		user.setPasswordHash(passwordEncoder.encode(newPassword));
		user.resetFailedAttempts();
        user.setLastPasswordChange(LocalDateTime.now());
        userRepository.save(user);

		// Mark token as used
		token.markAsUsed();
		passwordResetTokenRepository.save(token);

		// Send confirmation email
		emailService.sendPasswordChangedEmail(user.getEmail(), user.getFullName());

		log.info("Password reset successfully for userId: {}, email: {}", userId, user.getEmail());

		return ResetPasswordResponse.builder().success(true)
				.message("Password reset successfully. You can now login with your new password.").build();
	}

    @Override
    @Transactional
    public ForgotPasswordResponse resendOtp(String email, String ipAddress) {
		log.info("OTP resend requested for email: {}", email);

        // Reuse requestPasswordReset
        return requestPasswordReset(
            ForgotPasswordRequest.builder().email(email).build(),
            ipAddress
        );
    }

	@Override
	@Transactional
    @Auditable(
            value = AuditActionType.PASSWORD_RESET,
            resourceType = AuditResourceType.USERS,
            criticality = AuditCriticality.CRITICAL,
            entityType = "User",
            messageTemplate = "Password reset via admin token for {details}",
            detailsParams = {"#request.email"},
            includeOldValues = false,
            includeNewValues = false
        )
	public ResetPasswordResponse resetPasswordWithAdminToken(
	        AdminResetPasswordRequest request,
	        String ipAddress) {
	    
	    String token = request.getToken();
	    String newPassword = request.getNewPassword();
	    String confirmPassword = request.getConfirmPassword();
	    
	    log.info("Admin token password reset attempt from IP: {}", ipAddress);
	    
	    // Validate password confirmation
	    if (!newPassword.equals(confirmPassword)) {
	        throw new ValidationException(
	            ErrorCode.VALIDATION_ERROR,
	            Map.of("confirmPassword", "Passwords do not match")
	        );
	    }
	    
	    // Validate and consume token from Redis
	    UUID userId = adminResetTokenService.validateAndConsumeToken(token);
	    
	    if (userId == null) {
	        log.warn("Invalid or expired admin reset token used from IP: {}", ipAddress);
	        throw new ValidationException(
	            ErrorCode.TOKEN_INVALID,
	            Map.of("token", "Invalid or expired reset token. Please request a new one.")
	        );
	    }
	    
	    // Find user
	    User user = userRepository.findById(userId)
	            .orElseThrow(() -> new ResourceNotFoundException(
	                ErrorCode.USER_NOT_FOUND,
	                "User not found"
	            ));
	    
		if (!user.getEmail().equals(request.getEmail())) {
			throw new ResourceNotFoundException(ErrorCode.USER_NOT_FOUND, "User not found");
		}
	    // Update password
	    user.setPasswordHash(passwordEncoder.encode(newPassword));
	    user.resetFailedAttempts(); // Also unlock if locked
        user.setLastPasswordChange(LocalDateTime.now());
	    userRepository.save(user);
	    
	    // Send confirmation email
	    emailService.sendPasswordChangedEmail(user.getEmail(), user.getFullName());
	    
	    log.info("Password reset successfully via admin token for userId: {}, email: {}", 
	             userId, user.getEmail());
	    
	    return ResetPasswordResponse.builder()
	            .success(true)
	            .message("Password reset successfully. You can now login with your new password.")
	            .build();
	}
	
	@Override
	@Transactional
	@Scheduled(cron = "0 */5 * * * *") // Every 5 minutes
	public void cleanupExpiredTokens() {
		log.debug("Starting cleanup of expired password reset tokens");

		int deletedCount = passwordResetTokenRepository.deleteExpiredTokens(LocalDateTime.now());

		if (deletedCount > 0) {
			log.info("Cleaned up {} expired password reset tokens", deletedCount);
		}
	}

	private void checkRateLimit(String email) {
		LocalDateTime fifteenMinutesAgo = LocalDateTime.now().minusMinutes(15);
		long recentAttempts = passwordResetTokenRepository.countRecentAttemptsByEmail(email, fifteenMinutesAgo);

		if (recentAttempts >= MAX_ATTEMPTS_PER_15_MINUTES) {
			log.warn("Rate limit exceeded for email: {}", email);
			throw new ValidationException(ErrorCode.VALIDATION_ERROR,
					Map.of("email", "Too many password reset requests. Please try again later."));
		}
	}

	private String generateOtp() {
		int otp = RANDOM.nextInt(900000) + 100000; // Generates 6-digit number (100000-999999)
		return String.valueOf(otp);
	}
}

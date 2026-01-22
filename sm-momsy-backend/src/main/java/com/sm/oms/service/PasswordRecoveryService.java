// src/main/java/com/sm/oms/service/PasswordRecoveryService.java
package com.sm.oms.service;

import com.sm.oms.dto.request.AdminResetPasswordRequest;
import com.sm.oms.dto.request.ForgotPasswordRequest;
import com.sm.oms.dto.request.ResetPasswordRequest;
import com.sm.oms.dto.request.VerifyOtpRequest;
import com.sm.oms.dto.response.ForgotPasswordResponse;
import com.sm.oms.dto.response.ResetPasswordResponse;
import com.sm.oms.dto.response.VerifyOtpResponse;

public interface PasswordRecoveryService {
    
    ForgotPasswordResponse requestPasswordReset(ForgotPasswordRequest request, String ipAddress);
    
    VerifyOtpResponse verifyOtp(VerifyOtpRequest request, String ipAddress);
    
    ResetPasswordResponse resetPassword(ResetPasswordRequest request, String ipAddress);
    
    ForgotPasswordResponse resendOtp(String email, String ipAddress);
    
    void cleanupExpiredTokens();
    
    /**
     * Reset password using admin-generated token
     * @param request Admin reset password request
     * @param ipAddress Client IP address
     * @return Reset password response
     */
    ResetPasswordResponse resetPasswordWithAdminToken(
        AdminResetPasswordRequest request,
        String ipAddress
    );
}
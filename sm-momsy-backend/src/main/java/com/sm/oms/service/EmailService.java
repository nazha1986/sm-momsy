// src/main/java/com/sm/oms/service/EmailService.java
package com.sm.oms.service;

public interface EmailService {
    
    void sendPasswordResetEmail(String toEmail, String resetToken);
    
    void sendWelcomeEmail(String toEmail, String userName);
    
    void sendAccountLockedEmail(String toEmail, String userName);
    
    void sendPasswordChangedEmail(String toEmail, String userName);
    
    void sendOtpEmail(String toEmail, String userName, String otp, int expirationMinutes);

    void sendAdminResetPasswordEmail(String toEmail, String userName, String resetUrl, int expirationHours);

    void sendAccountUnlockedEmail(String toEmail, String userName);
    
    void sendTrackingNotification(String toEmail, String subject, String htmlContent);

}
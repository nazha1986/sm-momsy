package com.sm.oms.service.impl;

import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mail.javamail.MimeMessageHelper;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;

import com.sm.oms.config.ApplicationProperties;
import com.sm.oms.service.EmailService;
import jakarta.mail.internet.MimeMessage;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailServiceImpl implements EmailService {

    private final JavaMailSender mailSender;
    private final ApplicationProperties applicationProperties;
    
    @Async
    @Override
    public void sendPasswordResetEmail(String toEmail, String resetToken) {
    	if (!applicationProperties.getDeploy().isSendEmailsEnabled()) {
            log.warn("Invio email disabilitato");
            return;
        }
        log.info("Sending password reset email to: {}", toEmail);

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            
            helper.setTo(toEmail);
            helper.setSubject("Password Reset Request - SM Momsy");
            
            String resetUrl = applicationProperties.getFrontendUrl() + "/reset-password?token=" + resetToken;
            
            String htmlContent = String.format(
                """
                <!DOCTYPE html>
                <html>
                <head>
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
                    <style>
                        body { 
                            font-family: Arial, sans-serif !important; 
                            line-height: 1.6 !important; 
                            color: #333333 !important;
                            margin: 0 !important;
                            padding: 0 !important;
                            background-color: #f4f4f4 !important;
                        }
                        .container { 
                            max-width: 600px !important; 
                            margin: 0 auto !important; 
                            padding: 20px !important;
                            background-color: #ffffff !important;
                        }
                        .header { 
                            background-color: #1976d2 !important; 
                            color: #ffffff !important; 
                            padding: 30px 20px !important; 
                            text-align: center !important;
                            border-radius: 5px 5px 0 0 !important;
                        }
                        .header h1 {
                            margin: 0 !important;
                            font-size: 24px !important;
                            color: #ffffff !important;
                        }
                        .content { 
                            background-color: #f9f9f9 !important; 
                            padding: 30px !important; 
                            border-radius: 5px !important; 
                            margin: 20px 0 !important;
                        }
                        .button { 
                            display: inline-block !important; 
                            padding: 15px 30px !important; 
                            background-color: #1976d2 !important; 
                            color: #ffffff !important; 
                            text-decoration: none !important; 
                            border-radius: 5px !important; 
                            font-weight: bold !important; 
                            margin: 20px 0 !important;
                            text-align: center !important;
                        }
                        .warning { 
                            color: #cc6600 !important; 
                            font-weight: bold !important; 
                            background-color: #fff3cd !important; 
                            padding: 15px !important; 
                            border-left: 4px solid #cc6600 !important; 
                            margin: 20px 0 !important;
                            border-radius: 3px !important;
                        }
                        .footer { 
                            text-align: center !important; 
                            color: #666666 !important; 
                            font-size: 12px !important; 
                            margin-top: 20px !important;
                            padding: 20px !important;
                        }
                        code {
                            background: #f0f0f0 !important;
                            padding: 5px 10px !important;
                            border-radius: 3px !important;
                            display: inline-block !important;
                            word-break: break-all !important;
                        }
                        @media only screen and (max-width: 600px) {
                            .container {
                                width: 100%% !important;
                                padding: 10px !important;
                            }
                            .content {
                                padding: 20px !important;
                            }
                            .button {
                                display: block !important;
                                width: 100%% !important;
                            }
                        }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h1>SM Momsy</h1>
                        </div>
                        <div class="content">
                            <h2>Password Reset Request</h2>
                            <p>You have requested to reset your password.</p>
                            <p>Click the button below to reset your password:</p>
                            <center>
                                <a href="%s" class="button">Reset Password</a>
                            </center>
                            <p style="color: #666666; font-size: 14px;">
                                Or copy and paste this link into your browser:<br>
                                <code>%s</code>
                            </p>
                            <div class="warning">
                                ⏰ <strong>Important:</strong> This link will expire in <strong>1 hour</strong>.
                            </div>
                            <p style="color: #999999; font-size: 13px;">
                                ⚠️ If you did not request this, please ignore this email.
                            </p>
                        </div>
                        <div class="footer">
                            <p>&copy; 2026 SM Momsy. All rights reserved.</p>
                            <p>This is an automated message, please do not reply.</p>
                        </div>
                    </div>
                </body>
                </html>
                """,
                resetUrl, resetUrl
            );
            
            helper.setText(htmlContent, true);
            mailSender.send(message);
            log.info("Password reset email sent successfully to: {}", toEmail);
        } catch (Exception ex) {
            log.error("Failed to send password reset email to: {}", toEmail, ex);
        }
    }

    @Async
    @Override
    public void sendWelcomeEmail(String toEmail, String userName) {
    	if (!applicationProperties.getDeploy().isSendEmailsEnabled()) {
            log.warn("Invio email disabilitato");
            return;
        }
        log.info("Sending welcome email to: {}", toEmail);

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            
            helper.setTo(toEmail);
            helper.setSubject("Welcome to SM Momsy");
            
            String htmlContent = String.format(
                """
                <!DOCTYPE html>
                <html>
                <head>
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
                    <style>
                        body { 
                            font-family: Arial, sans-serif !important; 
                            line-height: 1.6 !important; 
                            color: #333333 !important;
                            margin: 0 !important;
                            padding: 0 !important;
                            background-color: #f4f4f4 !important;
                        }
                        .container { 
                            max-width: 600px !important; 
                            margin: 0 auto !important; 
                            padding: 20px !important;
                            background-color: #ffffff !important;
                        }
                        .header { 
                            background-color: #1976d2 !important; 
                            color: #ffffff !important; 
                            padding: 30px 20px !important; 
                            text-align: center !important;
                            border-radius: 5px 5px 0 0 !important;
                        }
                        .header h1 {
                            margin: 0 !important;
                            font-size: 24px !important;
                            color: #ffffff !important;
                        }
                        .content { 
                            background-color: #f9f9f9 !important; 
                            padding: 30px !important; 
                            border-radius: 5px !important; 
                            margin: 20px 0 !important;
                        }
                        .success-box { 
                            background-color: #d4edda !important; 
                            border-left: 4px solid #28a745 !important; 
                            padding: 15px !important; 
                            margin: 20px 0 !important;
                            border-radius: 3px !important;
                        }
                        .button { 
                            display: inline-block !important; 
                            padding: 15px 30px !important; 
                            background-color: #1976d2 !important; 
                            color: #ffffff !important; 
                            text-decoration: none !important; 
                            border-radius: 5px !important; 
                            font-weight: bold !important; 
                            margin: 20px 0 !important;
                            text-align: center !important;
                        }
                        .footer { 
                            text-align: center !important; 
                            color: #666666 !important; 
                            font-size: 12px !important; 
                            margin-top: 20px !important;
                            padding: 20px !important;
                        }
                        @media only screen and (max-width: 600px) {
                            .container {
                                width: 100%% !important;
                                padding: 10px !important;
                            }
                            .content {
                                padding: 20px !important;
                            }
                            .button {
                                display: block !important;
                                width: 100%% !important;
                            }
                        }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h1>Welcome to SM Momsy</h1>
                        </div>
                        <div class="content">
                            <h2>Hello %s,</h2>
                            <div class="success-box">
                                ✅ <strong>Your account has been created successfully!</strong>
                            </div>
                            <p>Welcome to SM Momsy Maritime Order Management System!</p>
                            <p>You can now access your account and start managing orders efficiently.</p>
                            <center>
                                <a href="%s" class="button">Go to Dashboard</a>
                            </center>
                            <p style="color: #666666;">
                                If you have any questions, please contact your administrator.
                            </p>
                        </div>
                        <div class="footer">
                            <p>&copy; 2026 SM Momsy. All rights reserved.</p>
                            <p>This is an automated message, please do not reply.</p>
                        </div>
                    </div>
                </body>
                </html>
                """,
                userName, applicationProperties.getFrontendUrl()
            );
            
            helper.setText(htmlContent, true);
            mailSender.send(message);
            log.info("Welcome email sent successfully to: {}", toEmail);
        } catch (Exception ex) {
            log.error("Failed to send welcome email to: {}", toEmail, ex);
        }
    }

    @Async
    @Override
    public void sendAccountLockedEmail(String toEmail, String userName) {
    	if (!applicationProperties.getDeploy().isSendEmailsEnabled()) {
            log.warn("Invio email disabilitato");
            return;
        }
        log.info("Sending account locked email to: {}", toEmail);

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            
            helper.setTo(toEmail);
            helper.setSubject("Account Locked - SM Momsy");
            
            String htmlContent = String.format(
                """
                <!DOCTYPE html>
                <html>
                <head>
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
                    <style>
                        body { 
                            font-family: Arial, sans-serif !important; 
                            line-height: 1.6 !important; 
                            color: #333333 !important;
                            margin: 0 !important;
                            padding: 0 !important;
                            background-color: #f4f4f4 !important;
                        }
                        .container { 
                            max-width: 600px !important; 
                            margin: 0 auto !important; 
                            padding: 20px !important;
                            background-color: #ffffff !important;
                        }
                        .header { 
                            background-color: #1976d2 !important; 
                            color: #ffffff !important; 
                            padding: 30px 20px !important; 
                            text-align: center !important;
                            border-radius: 5px 5px 0 0 !important;
                        }
                        .header h1 {
                            margin: 0 !important;
                            font-size: 24px !important;
                            color: #ffffff !important;
                        }
                        .content { 
                            background-color: #f9f9f9 !important; 
                            padding: 30px !important; 
                            border-radius: 5px !important; 
                            margin: 20px 0 !important;
                        }
                        .danger-box { 
                            background-color: #f8d7da !important; 
                            border-left: 4px solid #dc3545 !important; 
                            padding: 15px !important; 
                            margin: 20px 0 !important;
                            border-radius: 3px !important;
                        }
                        .info-box { 
                            background-color: #e7f3ff !important; 
                            border-left: 4px solid #1976d2 !important; 
                            padding: 15px !important; 
                            margin: 20px 0 !important;
                            border-radius: 3px !important;
                        }
                        .footer { 
                            text-align: center !important; 
                            color: #666666 !important; 
                            font-size: 12px !important; 
                            margin-top: 20px !important;
                            padding: 20px !important;
                        }
                        @media only screen and (max-width: 600px) {
                            .container {
                                width: 100%% !important;
                                padding: 10px !important;
                            }
                            .content {
                                padding: 20px !important;
                            }
                        }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h1> SM Momsy</h1>
                        </div>
                        <div class="content">
            		        <h2>🔒 Account Locked</h2>
                            <p>Hello <strong>%s</strong>,</p>
                            <div class="danger-box">
                                🚫 <strong>Your account has been temporarily locked</strong> due to multiple failed login attempts.
                            </div>
                            <p><strong>What does this mean?</strong></p>
                            <p>For security reasons, your account has been automatically locked after several unsuccessful login attempts.</p>
                            <div class="info-box">
                                ⏰ <strong>Automatic unlock:</strong> Your account will be automatically unlocked after <strong>15 minutes</strong>.
                            </div>
                            <p style="color: #999999; font-size: 13px;">
                                ⚠️ If you did not attempt to login, please contact your administrator immediately as this may indicate unauthorized access attempts.
                            </p>
                        </div>
                        <div class="footer">
                            <p>&copy; 2026 SM Momsy. All rights reserved.</p>
                            <p>This is an automated message, please do not reply.</p>
                        </div>
                    </div>
                </body>
                </html>
                """,
                userName
            );
            
            helper.setText(htmlContent, true);
            mailSender.send(message);
            log.info("Account locked email sent successfully to: {}", toEmail);
        } catch (Exception ex) {
            log.error("Failed to send account locked email to: {}", toEmail, ex);
        }
    }

    @Async
    @Override
    public void sendPasswordChangedEmail(String toEmail, String userName) {
    	if (!applicationProperties.getDeploy().isSendEmailsEnabled()) {
            log.warn("Invio email disabilitato");
            return;
        }
        log.info("Sending password changed email to: {}", toEmail);

        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            
            helper.setTo(toEmail);
            helper.setSubject("Password Changed - SM Momsy");
            
            String htmlContent = String.format(
                """
                <!DOCTYPE html>
                <html>
                <head>
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
                    <style>
                        body { 
                            font-family: Arial, sans-serif !important; 
                            line-height: 1.6 !important; 
                            color: #333333 !important;
                            margin: 0 !important;
                            padding: 0 !important;
                            background-color: #f4f4f4 !important;
                        }
                        .container { 
                            max-width: 600px !important; 
                            margin: 0 auto !important; 
                            padding: 20px !important;
                            background-color: #ffffff !important;
                        }
                        .header { 
                            background-color: #1976d2 !important; 
                            color: #ffffff !important; 
                            padding: 30px 20px !important; 
                            text-align: center !important;
                            border-radius: 5px 5px 0 0 !important;
                        }
                        .header h1 {
                            margin: 0 !important;
                            font-size: 24px !important;
                            color: #ffffff !important;
                        }
                        .content { 
                            background-color: #f9f9f9 !important; 
                            padding: 30px !important; 
                            border-radius: 5px !important; 
                            margin: 20px 0 !important;
                        }
                        .success-box { 
                            background-color: #d4edda !important; 
                            border-left: 4px solid #28a745 !important; 
                            padding: 15px !important; 
                            margin: 20px 0 !important;
                            border-radius: 3px !important;
                        }
                        .warning { 
                            color: #cc6600 !important; 
                            font-weight: bold !important; 
                            background-color: #fff3cd !important; 
                            padding: 15px !important; 
                            border-left: 4px solid #cc6600 !important; 
                            margin: 20px 0 !important;
                            border-radius: 3px !important;
                        }
                        .footer { 
                            text-align: center !important; 
                            color: #666666 !important; 
                            font-size: 12px !important; 
                            margin-top: 20px !important;
                            padding: 20px !important;
                        }
                        @media only screen and (max-width: 600px) {
                            .container {
                                width: 100%% !important;
                                padding: 10px !important;
                            }
                            .content {
                                padding: 20px !important;
                            }
                        }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h1> SM Momsy</h1>
                        </div>
                        <div class="content">
            		        <h2>🔑 Password Changed</h2>
                            <p>Hello <strong>%s</strong>,</p>
                            <div class="success-box">
                                ✅ <strong>Your password has been changed successfully!</strong>
                            </div>
                            <p>This email confirms that your account password was recently changed.</p>
                            <p><strong>When did this happen?</strong><br>
                            Just now, from your account settings.</p>
                            <div class="warning">
                                ⚠️ <strong>Did not make this change?</strong><br>
                                If you did not change your password, please contact your administrator immediately. Your account security may be compromised.
                            </div>
                            <p style="color: #666666;">
                                We recommend using a strong, unique password and enabling two-factor authentication if available.
                            </p>
                        </div>
                        <div class="footer">
                            <p>&copy; 2026 SM Momsy. All rights reserved.</p>
                            <p>This is an automated message, please do not reply.</p>
                        </div>
                    </div>
                </body>
                </html>
                """,
                userName
            );
            
            helper.setText(htmlContent, true);
            mailSender.send(message);
            log.info("Password changed email sent successfully to: {}", toEmail);
        } catch (Exception ex) {
            log.error("Failed to send password changed email to: {}", toEmail, ex);
        }
    }
    
    @Async
    @Override
    public void sendOtpEmail(String toEmail, String userName, String otp, int expirationMinutes) {
    	if (!applicationProperties.getDeploy().isSendEmailsEnabled()) {
            log.warn("Invio email disabilitato");
            return;
        }
        log.info("Sending OTP email to: {}", toEmail);
        
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            
            helper.setTo(toEmail);
            helper.setSubject("Password Reset OTP - SM Momsy");
            
            String htmlContent = String.format(
                """
                <!DOCTYPE html>
                <html>
                <head>
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
                    <style>
                        body { 
                            font-family: Arial, sans-serif !important; 
                            line-height: 1.6 !important; 
                            color: #333333 !important;
                            margin: 0 !important;
                            padding: 0 !important;
                            background-color: #f4f4f4 !important;
                        }
                        .container { 
                            max-width: 600px !important; 
                            margin: 0 auto !important; 
                            padding: 20px !important;
                            background-color: #ffffff !important;
                        }
                        .header { 
                            background-color: #1976d2 !important; 
                            color: #ffffff !important; 
                            padding: 30px 20px !important; 
                            text-align: center !important;
                            border-radius: 5px 5px 0 0 !important;
                        }
                        .header h1 {
                            margin: 0 !important;
                            font-size: 24px !important;
                            color: #ffffff !important;
                        }
                        .content { 
                            background-color: #f9f9f9 !important; 
                            padding: 30px !important; 
                            border-radius: 5px !important; 
                            margin: 20px 0 !important;
                        }
                        .otp-code { 
                            font-size: 32px !important; 
                            font-weight: bold !important; 
                            color: #1976d2 !important; 
                            text-align: center !important; 
                            letter-spacing: 5px !important; 
                            padding: 20px !important; 
                            background-color: #ffffff !important; 
                            border-radius: 5px !important; 
                            margin: 20px 0 !important;
                            border: 2px solid #1976d2 !important;
                        }
                        .warning { 
                            color: #cc0000 !important; 
                            font-weight: bold !important;
                        }
                        .footer { 
                            text-align: center !important; 
                            color: #666666 !important; 
                            font-size: 12px !important; 
                            margin-top: 20px !important;
                            padding: 20px !important;
                        }
                        @media only screen and (max-width: 600px) {
                            .container {
                                width: 100%% !important;
                                padding: 10px !important;
                            }
                            .content {
                                padding: 20px !important;
                            }
                            .otp-code {
                                font-size: 24px !important;
                                letter-spacing: 3px !important;
                            }
                        }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h1>SM Momsy</h1>
                        </div>
                        <div class="content">
                            <h2>Password Reset Request</h2>
                            <p>Hello <strong>%s</strong>,</p>
                            <p>You have requested to reset your password. Please use the following OTP code:</p>
                            <div class="otp-code">%s</div>
                            <p>This code will expire in <strong>%d minutes</strong>.</p>
                            <p class="warning">⚠️ For security reasons, never share this code with anyone.</p>
                            <p>If you did not request a password reset, please ignore this email and ensure your account is secure.</p>
                        </div>
                        <div class="footer">
                            <p>&copy; 2026 SM Momsy. All rights reserved.</p>
                            <p>This is an automated message, please do not reply.</p>
                        </div>
                    </div>
                </body>
                </html>
                """,
                userName, otp, expirationMinutes
            );
            
            helper.setText(htmlContent, true);
            
            mailSender.send(message);
            log.info("OTP email sent successfully to: {}", toEmail);
        } catch (Exception ex) {
            log.error("Failed to send OTP email to: {}", toEmail, ex);
        }
    }
    
    @Async
    @Override
    public void sendAdminResetPasswordEmail(String toEmail, String userName, String resetUrl, int expirationHours) {
    	if (!applicationProperties.getDeploy().isSendEmailsEnabled()) {
            log.warn("Invio email disabilitato");
            return;
        }
        log.info("Sending admin-initiated password reset email to: {}", toEmail);
        
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            
            helper.setTo(toEmail);
            helper.setSubject("Password Reset Request - SM Momsy");
            
            String htmlContent = String.format(
                """
                <!DOCTYPE html>
                <html>
                <head>
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
                    <style>
                        body {
                            font-family: Arial, sans-serif !important;
                            line-height: 1.6 !important;
                            color: #333333 !important;
                            margin: 0 !important;
                            padding: 0 !important;
                            background-color: #f4f4f4 !important;
                        }
                        .container {
                            max-width: 600px !important;
                            margin: 0 auto !important;
                            padding: 20px !important;
                            background-color: #ffffff !important;
                        }
                        .header {
                            background-color: #1976d2 !important;
                            color: #ffffff !important;
                            padding: 30px 20px !important;
                            text-align: center !important;
                            border-radius: 5px 5px 0 0 !important;
                        }
                        .header h1 {
                            margin: 0 !important;
                            font-size: 24px !important;
                            color: #ffffff !important;
                        }
                        .content {
                            background-color: #f9f9f9 !important;
                            padding: 30px !important;
                            border-radius: 5px !important;
                            margin: 20px 0 !important;
                        }
                        .button {
                            display: inline-block !important;
                            padding: 15px 30px !important;
                            background-color: #1976d2 !important;
                            color: #ffffff !important;
                            text-decoration: none !important;
                            border-radius: 5px !important;
                            font-weight: bold !important;
                            margin: 20px 0 !important;
                            text-align: center !important;
                        }
                        .warning {
                            color: #cc6600 !important;
                            font-weight: bold !important;
                            background-color: #fff3cd !important;
                            padding: 15px !important;
                            border-left: 4px solid #cc6600 !important;
                            margin: 20px 0 !important;
                            border-radius: 3px !important;
                        }
                        .footer {
                            text-align: center !important;
                            color: #666666 !important;
                            font-size: 12px !important;
                            margin-top: 20px !important;
                            padding: 20px !important;
                        }
                        .info-box {
                            background-color: #e7f3ff !important;
                            border-left: 4px solid #1976d2 !important;
                            padding: 15px !important;
                            margin: 20px 0 !important;
                            border-radius: 3px !important;
                        }
                        code {
                            background: #f0f0f0 !important;
                            padding: 5px 10px !important;
                            border-radius: 3px !important;
                            display: inline-block !important;
                            word-break: break-all !important;
                        }
                        @media only screen and (max-width: 600px) {
                            .container {
                                width: 100%% !important;
                                padding: 10px !important;
                            }
                            .content {
                                padding: 20px !important;
                            }
                            .button {
                                display: block !important;
                                width: 100%% !important;
                            }
                        }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h1> SM Momsy</h1>
                        </div>
                        <div class="content">
            		        <h2>Password Reset Request</h2>
                            <p>Hello <strong>%s</strong>,</p>
                            <p>Your system administrator has initiated a password reset for your account.</p>
                            
                            <div class="info-box">
                                <strong>ℹ️ What does this mean?</strong><br>
                                An administrator has requested to reset your password. This is typically done to help you regain access to your account or for security reasons.
                            </div>
                            
                            <p>Click the button below to set a new password:</p>
                            
                            <center>
                                <a href="%s" class="button">Reset Your Password</a>
                            </center>
                            
                            <p style="color: #666666; font-size: 14px;">
                                Or copy and paste this link into your browser:<br>
                                <code>%s</code>
                            </p>
                            
                            <div class="warning">
                                ⏰ <strong>Important:</strong> This link will expire in <strong>%d hours</strong>.
                            </div>
                            
                            <p style="color: #999999; font-size: 13px;">
                                ⚠️ If you did not expect this email or did not request a password reset, please contact your administrator immediately.
                            </p>
                        </div>
                        <div class="footer">
                            <p>&copy; 2026 SM Momsy. All rights reserved.</p>
                            <p>This is an automated message, please do not reply.</p>
                        </div>
                    </div>
                </body>
                </html>
                """,
                userName,
                resetUrl,
                resetUrl,
                expirationHours
            );
            
            helper.setText(htmlContent, true);
            mailSender.send(message);
            
            log.info("Admin reset password email sent successfully to: {}", toEmail);
        } catch (Exception ex) {
            log.error("Failed to send admin reset password email to: {}", toEmail, ex);
            throw new RuntimeException("Failed to send email", ex);
        }
    }

    @Async
    @Override
    public void sendAccountUnlockedEmail(String toEmail, String userName) {
    	if (!applicationProperties.getDeploy().isSendEmailsEnabled()) {
            log.warn("Invio email disabilitato");
            return;
        }
        log.info("Sending account unlocked notification to: {}", toEmail);
        
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            
            helper.setTo(toEmail);
            helper.setSubject("Account Unlocked - SM Momsy");
            
            String htmlContent = String.format(
                """
                <!DOCTYPE html>
                <html>
                <head>
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
                    <style>
                        body {
                            font-family: Arial, sans-serif !important;
                            line-height: 1.6 !important;
                            color: #333333 !important;
                            margin: 0 !important;
                            padding: 0 !important;
                            background-color: #f4f4f4 !important;
                        }
                        .container {
                            max-width: 600px !important;
                            margin: 0 auto !important;
                            padding: 20px !important;
                            background-color: #ffffff !important;
                        }
                        .header {
                            background-color: #1976d2 !important;
                            color: #ffffff !important;
                            padding: 30px 20px !important;
                            text-align: center !important;
                            border-radius: 5px 5px 0 0 !important;
                        }
                        .header h1 {
                            margin: 0 !important;
                            font-size: 24px !important;
                            color: #ffffff !important;
                        }
                        .content {
                            background-color: #f9f9f9 !important;
                            padding: 30px !important;
                            border-radius: 5px !important;
                            margin: 20px 0 !important;
                        }
                        .success-box {
                            background-color: #d4edda !important;
                            border-left: 4px solid #28a745 !important;
                            padding: 15px !important;
                            margin: 20px 0 !important;
                            border-radius: 3px !important;
                        }
                        .footer {
                            text-align: center !important;
                            color: #666666 !important;
                            font-size: 12px !important;
                            margin-top: 20px !important;
                            padding: 20px !important;
                        }
                        ul {
                            padding-left: 20px !important;
                        }
                        ul li {
                            margin: 10px 0 !important;
                        }
                        @media only screen and (max-width: 600px) {
                            .container {
                                width: 100%% !important;
                                padding: 10px !important;
                            }
                            .content {
                                padding: 20px !important;
                            }
                        }
                    </style>
                </head>
                <body>
                    <div class="container">
                        <div class="header">
                            <h1> SM Momsy</h1>
                        </div>
                        <div class="content">
            		        <h2>🔓 Account Unlocked</h2>
                            <p>Hello <strong>%s</strong>,</p>
                            <div class="success-box">
                                ✅ <strong>Good news!</strong> Your account has been unlocked by an administrator.
                            </div>
                            
                            <p>Your account is now active and you can log in normally.</p>
                            
                            <p><strong>What happened?</strong></p>
                            <ul>
                                <li>Your failed login attempts counter has been reset to zero</li>
                                <li>Any temporary account locks have been removed</li>
                                <li>You can now access your account immediately</li>
                            </ul>
                            
                            <p style="color: #666666;">
                                If you were locked out due to forgotten password, consider using the "Forgot Password" feature on the login page to set a new password you'll remember.
                            </p>
                            
                            <p style="color: #999999; font-size: 13px;">
                                ⚠️ If you did not request this unlock or suspect unauthorized access, please contact your administrator immediately.
                            </p>
                        </div>
                        <div class="footer">
                            <p>&copy; 2026 SM Momsy. All rights reserved.</p>
                            <p>This is an automated message, please do not reply.</p>
                        </div>
                    </div>
                </body>
                </html>
                """,
                userName
            );
            
            helper.setText(htmlContent, true);
            mailSender.send(message);
            
            log.info("Account unlocked email sent successfully to: {}", toEmail);
        } catch (Exception ex) {
            log.error("Failed to send account unlocked email to: {}", toEmail, ex);
            // Don't throw exception, just log - unlock operation should succeed even if email fails
        }
    }
    
    @Async
    @Override
    public void sendTrackingNotification(String toEmail, String subject, String htmlContent) {
        if (!applicationProperties.getDeploy().isSendEmailsEnabled()) {
            log.warn("Email sending disabled");
            return;
        }
        
        log.info("Sending tracking notification email to: {}", toEmail);
        
        try {
            MimeMessage message = mailSender.createMimeMessage();
            MimeMessageHelper helper = new MimeMessageHelper(message, true, "UTF-8");
            
            helper.setTo(toEmail);
            helper.setSubject(subject);
            helper.setText(htmlContent, true);
            
            mailSender.send(message);
            log.info("✅ Tracking notification email sent successfully to: {}", toEmail);
        } catch (Exception ex) {
            log.error("❌ Failed to send tracking notification email to: {}", toEmail, ex);
        }
    }
}
// src/app/services/password-recovery.service.ts 
import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ClientsService } from '../clients/clients.service';
import {
  ForgotPasswordRequest,
  ForgotPasswordResponse,
  VerifyOtpRequest,
  VerifyOtpResponse,
  ResetPasswordRequest,
  ResetPasswordResponse,
  AdminResetPasswordRequest
} from '../clients/sm';

@Injectable({
  providedIn: 'root'
})
export class PasswordRecoveryService {
  constructor(private clientsService: ClientsService) {}

  /**
   * Step 1: Request password reset - Sends OTP to email
   */
  requestPasswordReset(email: string): Observable<ForgotPasswordResponse> {
    const request: ForgotPasswordRequest = { email };
    return this.clientsService.getSMAppClient().password.forgotPassword(request);
  }

  /**
   * Step 2: Verify OTP code
   */
  verifyOtp(email: string, otp: string): Observable<VerifyOtpResponse> {
    const request: VerifyOtpRequest = { email, otp };
    return this.clientsService.getSMAppClient().password.verifyOtp(request);
  }

  /**
   * Step 3: Reset password with validated token
   */
  resetPassword(resetToken: string, newPassword: string): Observable<ResetPasswordResponse> {
    const request: ResetPasswordRequest = { resetToken, newPassword };
    return this.clientsService.getSMAppClient().password.resetPasswordFromOtp(request);
  }

  /**
   * Resend OTP code
   */
  resendOtp(email: string): Observable<ForgotPasswordResponse> {
    const request: ForgotPasswordRequest = { email };
    return this.clientsService.getSMAppClient().password.resendOtp(request);
  }

  /**
   * Admin Reset Password - Reset password using admin token from email
   */
  adminResetPassword(
    token: string,
    email: string,
    newPassword: string,
    confirmPassword: string
  ): Observable<ResetPasswordResponse> {
    const request: AdminResetPasswordRequest = {
      token,
      email,
      newPassword,
      confirmPassword
    };
    return this.clientsService.getSMAppClient().password.adminResetPassword(request);
  }
}
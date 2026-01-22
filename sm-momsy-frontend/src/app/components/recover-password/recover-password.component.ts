// src/app/components/recover-password/recover-password.component.ts - REFACTORED
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormArray } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Subject, Subscription, interval } from 'rxjs';
import { debounceTime, distinctUntilChanged, takeUntil } from 'rxjs/operators';
import { FeatherModule } from 'angular-feather';

import { SpinnerComponent, AlertComponent } from '../shared';
import { PasswordRecoveryService } from '../../services/password-recovery.service';
import { ToastService } from '../../services/toast.service';
import { PasswordValidators } from '../../utils/password-validators';

type RecoveryStep = 'email' | 'otp' | 'reset';
type CreationStatus = 'idle' | 'processing' | 'completed';

@Component({
  selector: 'app-recover-password',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FeatherModule,
    SpinnerComponent,
    AlertComponent
  ],
  templateUrl: './recover-password.component.html',
  styleUrls: ['./recover-password.component.scss']
})
export class RecoverPasswordComponent implements OnInit, OnDestroy {
  // Form groups
  emailForm: FormGroup;
  otpForm: FormGroup;
  resetForm: FormGroup;

  // UI State
  currentStep: RecoveryStep = 'email';
  isLoading = false;
  errorMessage = '';
  userEmail = '';
  resetToken = '';
  
  // OTP Management
  resendCountdown = 60;
  private timerSubscription?: Subscription;
  
  // Password visibility
  showPassword = false;
  showConfirmPassword = false;
  passwordFocused = false;
  confirmPasswordFocused = false;
  
  // Password strength
  passwordStrength = 0;
  passwordStrengthLabel = '';
  passwordStrengthColor = '';
  
  // Status tracking
  creationStatus: CreationStatus = 'idle';
  creationStatusMessage = '';
  creationProgress = 0;
  
  // Cleanup
  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private passwordRecoveryService: PasswordRecoveryService,
    private toastService: ToastService
  ) {
    this.emailForm = this.createEmailForm();
    this.otpForm = this.createOtpForm();
    this.resetForm = this.createResetForm();
  }

  ngOnInit(): void {
    this.setupPasswordStrengthWatcher();
  }

  ngOnDestroy(): void {
    this.stopResendTimer();
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ==================== FORM CREATION ====================

  private createEmailForm(): FormGroup {
    return this.fb.group({
      email: ['', [Validators.required, Validators.email]]
    });
  }

  private createOtpForm(): FormGroup {
    return this.fb.group({
      otp: this.fb.array(
        Array(6).fill('').map(() => 
          this.fb.control('', [Validators.required, Validators.pattern(/^[0-9]$/)])
        )
      )
    });
  }

  private createResetForm(): FormGroup {
    return this.fb.group({
      password: ['', [
        Validators.required,
        Validators.minLength(8),
        PasswordValidators.strong
      ]],
      confirmPassword: ['', [Validators.required]]
    }, {
      validators: PasswordValidators.matchPassword('password', 'confirmPassword')
    });
  }

  // ==================== PASSWORD STRENGTH ====================

  private setupPasswordStrengthWatcher(): void {
    this.resetForm.get('password')?.valueChanges
      .pipe(
        debounceTime(200),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(password => {
        this.updatePasswordStrength(password);
      });
  }

  private updatePasswordStrength(password: string): void {
    if (password) {
      this.passwordStrength = PasswordValidators.calculateStrength(password);
      this.passwordStrengthLabel = PasswordValidators.getStrengthLabel(this.passwordStrength);
      this.passwordStrengthColor = PasswordValidators.getStrengthColor(this.passwordStrength);
    } else {
      this.passwordStrength = 0;
      this.passwordStrengthLabel = '';
      this.passwordStrengthColor = '';
    }
  }

  // ==================== STEP 1: EMAIL SUBMISSION ====================

  async handleEmailSubmit(): Promise<void> {
    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.userEmail = this.emailForm.value.email;

    try {
      const response = await this.passwordRecoveryService
        .requestPasswordReset(this.userEmail)
        .toPromise();

      if (response?.success) {
        this.handleEmailSuccess(response.message || 'Verification code sent');
      } else {
        this.errorMessage = response?.message || 'Failed to send verification code';
      }
    } catch (error) {
      this.handleEmailError(error);
    } finally {
      this.isLoading = false;
    }
  }

  private handleEmailSuccess(message: string): void {
    this.toastService.success(message, 'Email Sent');
    this.currentStep = 'otp';
    this.startResendTimer();
  }

  private handleEmailError(error: any): void {
    console.error('Request password reset failed:', error);
    
    const errorMessages: Record<number, string> = {
      404: 'Email address not found',
      429: 'Too many requests. Please try again later.',
    };

    this.errorMessage = errorMessages[error.status] 
      || error.error?.message 
      || 'Failed to send verification code. Please try again.';
  }

  // ==================== STEP 2: OTP VERIFICATION ====================

  get otpControls() {
    return (this.otpForm.get('otp') as FormArray).controls;
  }

  async handleOtpSubmit(): Promise<void> {
    if (this.otpForm.invalid) {
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    
    const otpCode = (this.otpForm.get('otp') as FormArray).value.join('');

    try {
      const response = await this.passwordRecoveryService
        .verifyOtp(this.userEmail, otpCode)
        .toPromise();

      if (response?.success && response.resetToken) {
        this.handleOtpSuccess(response.resetToken);
      } else {
        this.errorMessage = response?.message || 'Invalid verification code';
      }
    } catch (error) {
      this.handleOtpError(error);
    } finally {
      this.isLoading = false;
    }
  }

  private handleOtpSuccess(resetToken: string): void {
    this.resetToken = resetToken;
    this.toastService.success('Code verified successfully', 'Success');
    this.currentStep = 'reset';
    this.stopResendTimer();
  }

  private handleOtpError(error: any): void {
    console.error('OTP verification failed:', error);
    
    const errorMessages: Record<number, string> = {
      400: 'Invalid or expired verification code',
      429: 'Too many attempts. Please request a new code.',
    };

    this.errorMessage = errorMessages[error.status]
      || error.error?.message
      || 'Verification failed. Please try again.';
  }

  onOtpInput(event: any, index: number): void {
    const input = event.target as HTMLInputElement;
    const value = input.value;

    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      nextInput?.focus();
    }

    // Auto-submit when all fields are filled
    if (index === 5 && value) {
      const allFilled = this.otpControls.every(control => control.value);
      if (allFilled) {
        this.handleOtpSubmit();
      }
    }
  }

  onOtpKeyDown(event: KeyboardEvent, index: number): void {
    if (event.key === 'Backspace' && !this.otpControls[index].value && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`);
      prevInput?.focus();
    }
  }

  // ==================== STEP 3: PASSWORD RESET ====================

  async handlePasswordReset(): Promise<void> {
    if (this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      return;
    }

    this.showCreationProgress();

    try {
      const newPassword = this.resetForm.value.password;
      
      const response = await this.passwordRecoveryService
        .resetPassword(this.resetToken, newPassword)
        .toPromise();

      if (response?.success) {
        this.handleResetSuccess();
      } else {
        this.handleResetFailure(response?.message);
      }
    } catch (error) {
      this.handleResetError(error);
    }
  }

  private handleResetSuccess(): void {
    this.creationStatus = 'completed';
    this.creationStatusMessage = 'Password reset successfully!';
    this.creationProgress = 100;
    
    this.toastService.success(
      'Password reset successfully! Please login with your new password.',
      'Success'
    );

    // Redirect to login after 2 seconds
    setTimeout(() => {
      this.router.navigate(['/login']);
    }, 2000);
  }

  private handleResetFailure(message?: string): void {
    this.creationStatus = 'idle';
    this.errorMessage = message || 'Failed to reset password';
  }

  private handleResetError(error: any): void {
    console.error('Password reset failed:', error);
    this.creationStatus = 'idle';
    
    const errorMessages: Record<number, string> = {
      400: 'Invalid or expired reset token. Please start over.',
      422: 'Password does not meet requirements',
    };

    this.errorMessage = errorMessages[error.status]
      || error.error?.message
      || 'Failed to reset password. Please try again.';
  }

  private showCreationProgress(): void {
    this.creationStatus = 'processing';
    this.creationStatusMessage = 'Resetting your password...';
    this.creationProgress = 0;

    // Simulate progress
    const progressInterval = setInterval(() => {
      this.creationProgress += 10;
      if (this.creationProgress >= 90) {
        clearInterval(progressInterval);
      }
    }, 200);
  }

  // ==================== RESEND TIMER ====================

  startResendTimer(): void {
    this.resendCountdown = 60*5;
    this.timerSubscription = interval(1000)
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => {
        if (this.resendCountdown > 0) {
          this.resendCountdown--;
        } else {
          this.stopResendTimer();
        }
      });
  }

  stopResendTimer(): void {
    if (this.timerSubscription) {
      this.timerSubscription.unsubscribe();
      this.timerSubscription = undefined;
    }
  }

  async resendCode(): Promise<void> {
    if (this.resendCountdown === 0) {
      this.isLoading = true;
      
      try {
        const response = await this.passwordRecoveryService
          .resendOtp(this.userEmail)
          .toPromise();

        if (response?.success) {
          this.toastService.success('New code sent to your email', 'Code Sent');
          this.startResendTimer();
          
          // Clear OTP form
          (this.otpForm.get('otp') as FormArray).controls.forEach(control => {
            control.setValue('');
          });
          
          // Focus first OTP input
          setTimeout(() => {
            document.getElementById('otp-0')?.focus();
          }, 100);
        }
      } catch (error: any) {
        this.toastService.error(
          error.error?.message || 'Failed to resend code',
          'Error'
        );
      } finally {
        this.isLoading = false;
      }
    }
  }

  // ==================== PASSWORD VISIBILITY ====================

  togglePasswordVisibility(field: 'password' | 'confirmPassword'): void {
    if (field === 'password') {
      this.showPassword = !this.showPassword;
    } else {
      this.showConfirmPassword = !this.showConfirmPassword;
    }
  }

  // ==================== ERROR MESSAGES ====================

  getPasswordErrorMessage(): string {
    const control = this.resetForm.get('password');
    if (!control || !control.errors || !control.touched) {
      return '';
    }

    if (control.errors['required']) {
      return 'Password is required';
    }
    if (control.errors['minLength']) {
      return 'Password must be at least 8 characters';
    }
    if (control.errors['uppercase']) {
      return 'Password must contain at least one uppercase letter';
    }
    if (control.errors['lowercase']) {
      return 'Password must contain at least one lowercase letter';
    }
    if (control.errors['number']) {
      return 'Password must contain at least one number';
    }
    if (control.errors['special']) {
      return 'Password must contain at least one special character';
    }
    
    return 'Password does not meet requirements';
  }

  getConfirmPasswordErrorMessage(): string {
    const control = this.resetForm.get('confirmPassword');
    if (!control || !control.errors || !control.touched) {
      return '';
    }

    if (control.errors['required']) {
      return 'Please confirm your password';
    }
    if (control.errors['passwordMismatch'] || this.resetForm.errors?.['mismatch']) {
      return 'Passwords do not match';
    }
    
    return 'Invalid confirmation';
  }

  // ==================== NAVIGATION ====================

  backToLogin(): void {
    this.router.navigate(['/login']);
  }

  // ==================== UTILITY ====================

  isFieldInvalid(formGroup: FormGroup, fieldName: string): boolean {
    const field = formGroup.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }
}
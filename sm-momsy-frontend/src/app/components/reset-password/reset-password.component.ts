// src/app/components/admin-reset-password/admin-reset-password.component.ts
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, takeUntil } from 'rxjs/operators';
import { FeatherModule } from 'angular-feather';

import { SpinnerComponent, AlertComponent } from '../shared';
import { PasswordRecoveryService } from '../../services/password-recovery.service';
import { ToastService } from '../../services/toast.service';
import { PasswordValidators } from '../../utils/password-validators';

type ComponentStatus = 'idle' | 'processing' | 'completed' | 'error';

@Component({
  selector: 'app-reset-password',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FeatherModule,
    SpinnerComponent,
    AlertComponent
  ],
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.scss']
})
export class ResetPasswordComponent implements OnInit, OnDestroy {
  // Form
  resetForm: FormGroup;

  // UI State
  isLoading = false;
  errorMessage = '';
  status: ComponentStatus = 'idle';
  statusMessage = '';

  // Token from URL
  resetToken = '';

  // Password visibility
  showPassword = false;
  showConfirmPassword = false;

  // Password strength
  passwordStrength = 0;
  passwordStrengthLabel = '';
  passwordStrengthColor = '';
  passwordFocused = false;
  confirmPasswordFocused = false;
  // Cleanup
  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private route: ActivatedRoute,
    private passwordRecoveryService: PasswordRecoveryService,
    private toastService: ToastService
  ) {
    this.resetForm = this.createResetForm();
  }

  ngOnInit(): void {
    this.extractTokenFromUrl();
    this.setupPasswordStrengthWatcher();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ==================== INITIALIZATION ====================

  private createResetForm(): FormGroup {
    return this.fb.group({
      email: ['', [Validators.required, Validators.email]],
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

  private extractTokenFromUrl(): void {
    this.route.queryParams
      .pipe(takeUntil(this.destroy$))
      .subscribe(params => {
        this.resetToken = params['token'] || '';
        
        if (!this.resetToken) {
          this.errorMessage = 'Invalid or missing reset token';
          this.status = 'error';
        }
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

  // ==================== PASSWORD RESET SUBMIT ====================

  async handlePasswordReset(): Promise<void> {
    if (this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      return;
    }

    if (!this.resetToken) {
      this.errorMessage = 'Invalid reset token';
      return;
    }

    this.isLoading = true;
    this.status = 'processing';
    this.statusMessage = 'Resetting your password...';
    this.errorMessage = '';

    try {
      const { email, password, confirmPassword } = this.resetForm.value;

      const response = await this.passwordRecoveryService
        .adminResetPassword(this.resetToken, email, password, confirmPassword)
        .toPromise();

      if (response?.success) {
        this.handleResetSuccess();
      } else {
        this.handleResetFailure(response?.message);
      }
    } catch (error) {
      this.handleResetError(error);
    } finally {
      this.isLoading = false;
    }
  }

  private handleResetSuccess(): void {
    this.status = 'completed';
    this.statusMessage = 'Password reset successfully!';
    
    this.toastService.success(
      'Your password has been reset successfully. Please login with your new password.',
      'Success'
    );

    // Redirect to login after 2 seconds
    setTimeout(() => {
      this.router.navigate(['/login']);
    }, 2000);
  }

  private handleResetFailure(message?: string): void {
    this.status = 'error';
    this.errorMessage = message || 'Failed to reset password';
  }

  private handleResetError(error: any): void {
    console.error('Admin password reset failed:', error);
    this.status = 'error';

    const errorMessages: Record<number, string> = {
      400: 'Invalid or expired reset token. Please request a new one.',
      404: 'User not found with this email address.',
      422: 'Password does not meet requirements'
    };

    this.errorMessage = errorMessages[error.status] 
      || error.error?.message 
      || 'Failed to reset password. Please try again.';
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

  getEmailErrorMessage(): string {
    const control = this.resetForm.get('email');
    if (!control || !control.errors || !control.touched) {
      return '';
    }

    if (control.errors['required']) {
      return 'Email is required';
    }
    if (control.errors['email']) {
      return 'Please enter a valid email address';
    }
    return 'Invalid email';
  }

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

  isFieldInvalid(fieldName: string): boolean {
    const field = this.resetForm.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }
}
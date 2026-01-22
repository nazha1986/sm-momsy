// src/app/components/login/login.component.ts - REFACTORED
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { Subject } from 'rxjs';
import { debounceTime, distinctUntilChanged, takeUntil } from 'rxjs/operators';
import { FeatherModule } from 'angular-feather';

import { AuthService } from '../../services/auth.service';
import { SpinnerComponent, AlertComponent } from '../shared';
import { EmailValidators } from '../../utils/email-validator';
import { EnumsService } from '../../services/enums.service';

type LoginStatus = 'idle' | 'authenticating' | 'authenticated' | 'failed';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FeatherModule,
    SpinnerComponent,
    AlertComponent
  ],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit, OnDestroy {
  // Form
  loginForm: FormGroup;
  
  // UI State
  loginStatus: LoginStatus = 'idle';
  showPassword = false;
  passwordFocused = false;
  errorMessage = '';
  
  // Progress tracking
  loginProgress = 0;
  loginStatusMessage = '';
  
  // Cleanup
  private destroy$ = new Subject<void>();

  constructor(
    private formBuilder: FormBuilder,
    private router: Router,
    private authService: AuthService,
    private enumsService: EnumsService,
  ) {
    this.loginForm = this.createLoginForm();
  }

  ngOnInit(): void {
    this.clearErrorOnFormChange();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  // ==================== FORM CREATION ====================

  private createLoginForm(): FormGroup {
    return this.formBuilder.group({
      email: [
        'admin@sm.com',
        [Validators.required, Validators.email, EmailValidators.emailDomainValidator]
      ],
      password: [
        'Admin@sm2026!1',
        [Validators.required, Validators.minLength(6)]
      ],
      rememberMe: [false]
    });
  }

  // ==================== FORM VALIDATION ====================

  private clearErrorOnFormChange(): void {
    this.loginForm.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        if (this.errorMessage) {
          this.errorMessage = '';
        }
      });
  }

  isFieldInvalid(fieldName: string): boolean {
    const field = this.loginForm.get(fieldName);
    return !!(field && field.invalid && field.touched);
  }

  getFieldError(fieldName: string): string {
    const field = this.loginForm.get(fieldName);
    
    if (!field || !field.errors || !field.touched) {
      return '';
    }

    const errorMessages: Record<string, Record<string, string>> = {
      email: {
        required: 'Email is required',
        email: 'Please enter a valid email address'
      },
      password: {
        required: 'Password is required',
        minlength: 'Password must be at least 6 characters'
      }
    };

    const fieldErrors = errorMessages[fieldName];
    if (!fieldErrors) return '';

    const errorKey = Object.keys(field.errors)[0];
    return fieldErrors[errorKey] || 'Invalid input';
  }

  // ==================== LOGIN SUBMISSION ====================

  async onSubmit(): Promise<void> {
    if (this.loginForm.invalid) {
      this.markAllFieldsAsTouched();
      return;
    }

    this.startLogin();

    const { email, password, rememberMe } = this.loginForm.value;

    try {
      const result = await this.authService.login(email, password);
      
      if (result.success) {
        this.handleLoginSuccess(rememberMe);
      } else {
        this.handleLoginFailure(result.message);
      }
    } catch (error) {
      this.handleLoginError(error);
    }
  }

  private markAllFieldsAsTouched(): void {
    Object.keys(this.loginForm.controls).forEach(key => {
      this.loginForm.get(key)?.markAsTouched();
    });
  }

  private startLogin(): void {
    this.loginStatus = 'authenticating';
    this.loginStatusMessage = 'Verifying credentials...';
    this.errorMessage = '';
    this.loginProgress = 0;

    // Simulate progress
    this.simulateLoginProgress();
  }

  private simulateLoginProgress(): void {
    const progressInterval = setInterval(() => {
      if (this.loginProgress < 90 && this.loginStatus === 'authenticating') {
        this.loginProgress += 10;
        this.updateLoginStatusMessage();
      } else {
        clearInterval(progressInterval);
      }
    }, 600);
  }

  private updateLoginStatusMessage(): void {
    const messages = [
      'Verifying credentials...',
      'Checking permissions...',
      'Loading user data...',
      'Preparing dashboard...'
    ];
    
    const index = Math.floor(this.loginProgress / 25);
    this.loginStatusMessage = messages[Math.min(index, messages.length - 1)];
  }

  private handleLoginSuccess(rememberMe: boolean): void {
    this.loginStatus = 'authenticated';
    this.loginProgress = 100;
    this.loginStatusMessage = 'Login successful! Redirecting...';

    // Handle remember me
    if (rememberMe) {
      this.setRememberMe();
    }

    // Redirect after brief delay
    setTimeout(() => {
      this.redirectAfterLogin();
    }, 1000);
  }

  private handleLoginFailure(message?: string): void {
    this.loginStatus = 'failed';
    this.loginProgress = 0;
    this.errorMessage = message || 'Invalid email or password. Please try again.';
    
    // Reset to idle after showing error
    setTimeout(() => {
      this.loginStatus = 'idle';
    }, 300);
  }

  private handleLoginError(error: any): void {
    console.error('Login failed', error);
    this.loginStatus = 'failed';
    this.loginProgress = 0;
    this.errorMessage = 'An unexpected error occurred during login. Please try again.';
    
    setTimeout(() => {
      this.loginStatus = 'idle';
    }, 300);
  }

  // ==================== REMEMBER ME ====================

  private setRememberMe(): void {
    // Store a flag that user wants to be remembered
    localStorage.setItem('sm_remember_me', 'true');
    
    // Optionally extend token expiration on server side
    // This would require additional API support
  }

  // ==================== NAVIGATION ====================

  private redirectAfterLogin(): void {
    const redirectUrl = sessionStorage.getItem('redirectUrl') || '/dashboard';
    sessionStorage.removeItem('redirectUrl');
    this.enumsService.loadAll();
    this.router.navigate([redirectUrl]);
  }

  navigateToRecover(): void {
    this.router.navigate(['/recover-password']);
  }

  // ==================== PASSWORD VISIBILITY ====================

  togglePasswordVisibility(): void {
    this.showPassword = !this.showPassword;
  }

  // ==================== GETTERS ====================

  get isLoading(): boolean {
    return this.loginStatus === 'authenticating';
  }

  get isAuthenticated(): boolean {
    return this.loginStatus === 'authenticated';
  }

  get showLoadingProgress(): boolean {
    return this.loginStatus === 'authenticating' || this.loginStatus === 'authenticated';
  }
}
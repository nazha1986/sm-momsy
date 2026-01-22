// src/app/services/auth.service.ts - REFACTORED
import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, firstValueFrom, catchError, throwError } from 'rxjs';
import { User, UserRole, SystemResource, ResourceAction, hasPermission, DEFAULT_PERMISSIONS_BY_ROLE } from '../models/user.model';
import { ClientsService } from '../clients/clients.service';
import { AuthResponse, UserResponse, LoginRequest } from '../clients/sm';
import { ToastService } from './toast.service';

interface LoginResult {
  success: boolean;
  message?: string;
  user?: User;
}

interface LoginError {
  status: number;
  message: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly TOKEN_KEY = 'sm_token';
  private readonly REFRESH_TOKEN_KEY = 'sm_refresh_token';
  private readonly USER_KEY = 'sm_user';

  private currentUserSubject = new BehaviorSubject<User | null>(null);
  public currentUser$ = this.currentUserSubject.asObservable();

  constructor(private clientsService: ClientsService, private toastService: ToastService) {
    this.initializeAuth();
  }

  // ==================== INITIALIZATION ====================

  private initializeAuth(): void {
    this.loadUserFromStorage();
  }

  private loadUserFromStorage(): void {
    const token = this.getStoredToken();
    const userData = this.getStoredUser();

    if (token && userData) {
      try {
        const user = this.parseUserData(userData);
        this.setCurrentUser(user);
      } catch (error) {
        console.error('Error loading user data:', error);
        this.clearAuth();
      }
    }
  }

  // ==================== AUTHENTICATION ====================

  async login(email: string, password: string): Promise<LoginResult> {
    try {
      const loginRequest: LoginRequest = { email, password };
      
      const authResponse = await this.performLogin(loginRequest);
      
      if (!this.isValidAuthResponse(authResponse)) {
        return this.createErrorResult('Invalid response from server');
      }

      this.handleSuccessfulLogin(authResponse);
      
      // ✅ CLEAR ALL ERROR TOASTS ON SUCCESSFUL LOGIN
      this.toastService.clearErrorToasts();
      
      return {
        success: true,
        user: this.currentUserSubject.value || undefined
      };
      
    } catch (error) {
      return this.handleLoginError(error);
    }
  }

  private async performLogin(loginRequest: LoginRequest): Promise<AuthResponse> {
    return firstValueFrom(
      this.clientsService
        .getSMAppClient()
        .auth
        .login(loginRequest)
        .pipe(
          catchError(err => {
            console.error('Login API call failed:', err);
            return throwError(() => err);
          })
        )
    );
  }

  private isValidAuthResponse(response: AuthResponse): boolean {
    return !!(response.accessToken && response.user);
  }

  private handleSuccessfulLogin(authResponse: AuthResponse): void {
    // Store tokens
    this.storeToken(authResponse.accessToken!);
    
    if (authResponse.refreshToken) {
      this.storeRefreshToken(authResponse.refreshToken);
    }

    // Map and store user
    const user = this.mapUserResponseToUser(authResponse.user!);
    this.storeUser(user);
    this.setCurrentUser(user);
  }

  private handleLoginError(error: any): LoginResult {
    const loginError = this.parseLoginError(error);
    
    console.error(`Login failed [${loginError.status}]:`, loginError.message);
    
    return {
      success: false,
      message: loginError.message
    };
  }

  private parseLoginError(error: any): LoginError {
    const status = error.status || 0;
    
    const errorMessages: Record<number, string> = {
      401: 'Invalid email or password',
      423: 'Account locked. Please contact administrator.',
      429: 'Too many login attempts. Please try again later.',
      0: 'Network error. Please check your connection.'
    };

    const message = errorMessages[status] 
      || error.error?.message 
      || 'An error occurred during login. Please try again.';

    return { status, message };
  }

  private createErrorResult(message: string): LoginResult {
    return { success: false, message };
  }

  // ==================== LOGOUT ====================

  logout(): void {
    const token = this.getStoredToken();
    
    if (token) {
      this.performLogoutCall(token).catch(err => 
        console.warn('Logout call failed:', err)
      );
    }

    this.clearAuth();
  }

  private async performLogoutCall(token: string): Promise<void> {
    return firstValueFrom(
      this.clientsService
        .getSMAppClient()
        .auth
        .logout(`Bearer ${token}`)
    );
  }

  private clearAuth(): void {
    this.clearStorage();
    this.setCurrentUser(null);
  }

  // ==================== USER MANAGEMENT ====================

  private setCurrentUser(user: User | null): void {
    this.currentUserSubject.next(user);
  }

  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }

  isAuthenticated(): boolean {
    return !!this.getStoredToken();
  }

  // ==================== PERMISSIONS ====================

  hasRole(role: UserRole): boolean {
    const user = this.getCurrentUser();
    return user?.role === role;
  }

  hasRoles(roles: UserRole[]): boolean {
    const user = this.getCurrentUser();
    return user ? roles.includes(user.role) : false;
  }

  hasPermission(resource: SystemResource, action: ResourceAction): boolean {
    const user = this.getCurrentUser();
    return user ? hasPermission(user, resource, action) : false;
  }

  hasAnyPermission(permissions: {resource: SystemResource; action: ResourceAction}[]): boolean {
    return permissions.some(p => this.hasPermission(p.resource, p.action));
  }

  hasAllPermissions(permissions: {resource: SystemResource; action: ResourceAction}[]): boolean {
    return permissions.every(p => this.hasPermission(p.resource, p.action));
  }

  // ==================== STORAGE ====================

  private getStoredToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  private getStoredUser(): string | null {
    return localStorage.getItem(this.USER_KEY);
  }

  private storeToken(token: string): void {
    localStorage.setItem(this.TOKEN_KEY, token);
  }

  private storeRefreshToken(token: string): void {
    localStorage.setItem(this.REFRESH_TOKEN_KEY, token);
  }

  private storeUser(user: User): void {
    localStorage.setItem(this.USER_KEY, JSON.stringify(user));
  }

  private clearStorage(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.REFRESH_TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
  }

  getToken(): string | null {
    return this.getStoredToken();
  }

  // ==================== MAPPING ====================

  private parseUserData(userData: string): User {
    const user = JSON.parse(userData);
    
    // Convert date strings back to Date objects
    if (user.lastLogin) user.lastLogin = new Date(user.lastLogin);
    if (user.createdAt) user.createdAt = new Date(user.createdAt);
    if (user.updatedAt) user.updatedAt = new Date(user.updatedAt);
    if (user.lastPasswordChange) user.updatedAt = new Date(user.lastPasswordChange);

    return user;
  }

  private mapUserResponseToUser(userResponse: UserResponse): User {
    return {
      id: userResponse.id || '',
      firstName: userResponse.firstName || '',
      lastName: userResponse.lastName || '',
      email: userResponse.email || '',
      phone: userResponse.phone,
      whatsappPhone: userResponse.whatsappPhone,
      role: (userResponse.role as UserRole) || 'VIEWER',
      status: (userResponse.status as any) || 'ACTIVE',
      locations: this.mapLocations(userResponse.locations as any),
      language: (userResponse.language as any) || 'EN',
      permissions: userResponse.permissions || this.getDefaultPermissions(userResponse.role as UserRole),
      emailNotifications: userResponse.emailNotifications ?? true,
      whatsappNotifications: userResponse.whatsappNotifications ?? false,
      inAppNotifications: userResponse.inAppNotifications ?? true,
      notificationStartTime: userResponse.notificationStartTime,
      notificationEndTime: userResponse.notificationEndTime,
      lastLogin: this.parseDate(userResponse.lastLogin),
      lastLoginIp: userResponse.lastLoginIp,
      failedAttempts: userResponse.failedAttempts || 0,
      createdAt: this.parseDate(userResponse.createdAt) || new Date(),
      createdBy: userResponse.createdBy || 'system',
      updatedAt: this.parseDate(userResponse.updatedAt) || new Date(),
      lastPasswordChange: this.parseDate(userResponse.lastPasswordChange),
      updatedBy: userResponse.updatedBy || 'system',
      avatar: userResponse.avatar
    };
  }

  private mapLocations(locations: any[]): any[] {
    if (!locations || locations.length === 0) return ['ITALY'];
    return locations.map(loc => loc.code);
  }

  private getDefaultPermissions(role: UserRole): any {
    return DEFAULT_PERMISSIONS_BY_ROLE[role] || DEFAULT_PERMISSIONS_BY_ROLE.VIEWER;
  }

  private formatLocalTime(localTime: any): string {
    if (!localTime) return '08:00';
    
    const hour = String(localTime.hour || 0).padStart(2, '0');
    const minute = String(localTime.minute || 0).padStart(2, '0');
    
    return `${hour}:${minute}`;
  }

  private parseDate(dateString: string | undefined): Date | undefined {
    if (!dateString) return undefined;
    return new Date(dateString);
  }
}
// src/app/services/users.service.ts - FIXED VERSION
import { Injectable } from '@angular/core';
import { Observable, map, catchError, throwError } from 'rxjs';
import { ClientsService } from '../clients/clients.service';
import { 
  UserResponse, 
  UserCreateRequest, 
  UserUpdateRequest, 
  PageResponse,
  UserStatsResponse 
} from '../clients/sm';
import { User, UserStats, Location } from '../models/user.model';

// ✅ Interface per parametri API
export interface UserQueryParams {
  search?: string;
  role?: 'ADMIN' | 'OPERATOR' | 'VIEWER';
  status?: 'ACTIVE' | 'DISABLED';
  locationIds?: string[];
  page?: number;        // 0-indexed per backend
  size?: number;
  sortBy?: string;
  sortDirection?: 'ASC' | 'DESC';
}

// ✅ Interface per risposta paginata
export interface PaginatedUsersResponse {
  users: User[];
  totalElements: number;
  totalPages: number;
  currentPage: number;
  pageSize: number;
  first: boolean;
  last: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class UsersService {

  constructor(private clientsService: ClientsService) {}

  /**
   * ✅ Get all users with SERVER-SIDE pagination and filtering
   */
  getAllUsers(params?: UserQueryParams): Observable<PaginatedUsersResponse> {
    
    return this.clientsService
      .getSMAppClient()
      .user
      .getAllUsers(
        params?.search,
        params?.role,
        params?.status,
        params?.locationIds,
        params?.page ?? 0,
        params?.size ?? 10,
        params?.sortBy,
        params?.sortDirection
      )
      .pipe(
        map(response => this.mapPageResponse(response)),
        catchError(this.handleError)
      );
  }

  /**
   * Get single user by ID
   */
  getUserById(id: string): Observable<User> {
    return this.clientsService
      .getSMAppClient()
      .user
      .getUserById(id)
      .pipe(
        map(userResponse => this.mapUserResponseToUser(userResponse)),
        catchError(this.handleError)
      );
  }

  /**
   * Get user statistics
   */
  getUserStats(): Observable<UserStats> {
    return this.clientsService
      .getSMAppClient()
      .user
      .getUserStats()
      .pipe(
        map(response => this.mapStatsResponseToStats(response)),
        catchError(this.handleError)
      );
  }

  // ==================== CREATE / UPDATE ====================

  createUser(userData: UserCreateRequest): Observable<User> {
    return this.clientsService
      .getSMAppClient()
      .user
      .createUser(userData)
      .pipe(
        map(userResponse => this.mapUserResponseToUser(userResponse)),
        catchError(this.handleError)
      );
  }

  updateUser(id: string, updates: UserUpdateRequest): Observable<User> {
    return this.clientsService
      .getSMAppClient()
      .user
      .updateUser(id, updates)
      .pipe(
        map(userResponse => this.mapUserResponseToUser(userResponse)),
        catchError(this.handleError)
      );
  }

  deleteUser(id: string): Observable<void> {
    return this.clientsService
      .getSMAppClient()
      .user
      .deleteUser(id)
      .pipe(
        map(() => void 0),
        catchError(this.handleError)
      );
  }

  // ==================== BULK OPERATIONS ====================

  bulkUpdateUsers(userIds: string[], updates: UserUpdateRequest): Observable<{ success: number, failed: number }> {
    return this.clientsService
      .getSMAppClient()
      .user
      .bulkUpdateUsers(userIds, updates)
      .pipe(
        map(result => ({
          success: Object.keys(result).length,
          failed: 0
        })),
        catchError(this.handleError)
      );
  }

  bulkDeleteUsers(userIds: string[]): Observable<{ success: number, failed: number }> {
    return this.clientsService
      .getSMAppClient()
      .user
      .bulkDeleteUsers(userIds)
      .pipe(
        map(result => ({
          success: Object.keys(result).length,
          failed: 0
        })),
        catchError(this.handleError)
      );
  }

  // ==================== SPECIFIC ACTIONS ====================

  toggleUserStatus(id: string): Observable<User> {
    return this.clientsService
      .getSMAppClient()
      .user
      .toggleUserStatus(id)
      .pipe(
        map(userResponse => this.mapUserResponseToUser(userResponse)),
        catchError(this.handleError)
      );
  }

  changeUserRole(id: string, newRole: 'ADMIN' | 'OPERATOR' | 'VIEWER'): Observable<User> {
    return this.clientsService
      .getSMAppClient()
      .user
      .changeUserRole(id, newRole)
      .pipe(
        map(userResponse => this.mapUserResponseToUser(userResponse)),
        catchError(this.handleError)
      );
  }

  resetUserPassword(id: string): Observable<{ message: string }> {
    return this.clientsService
      .getSMAppClient()
      .user
      .resetUserPassword(id)
      .pipe(
        map(result => ({ 
          message: ((result['message'] as unknown) as string) || 'Password reset email sent' 
        })),
        catchError(this.handleError)
      );
  }

  checkEmailAvailability(email: string, excludeUserId?: string): Observable<boolean> {
    return this.clientsService
      .getSMAppClient()
      .user
      .checkEmailAvailability(email, excludeUserId)
      .pipe(
        map(result => result['available'] || false),
        catchError(this.handleError)
      );
  }

  // ==================== MAPPING FUNCTIONS ====================

  /**
   * ✅ Map PageResponse to PaginatedUsersResponse
   */
  private mapPageResponse(pageResponse: PageResponse): PaginatedUsersResponse {
    const users = this.mapContentToUsers(pageResponse.content || []);
    
    return {
      users,
      totalElements: pageResponse.totalElements || 0,
      totalPages: pageResponse.totalPages || 0,
      currentPage: pageResponse.pageNumber || 0,
      pageSize: pageResponse.pageSize || 10,
      first: pageResponse.first ?? true,
      last: pageResponse.last ?? false
    };
  }

  /**
   * Map content array to User array
   */
  private mapContentToUsers(content: any[]): User[] {
    if (!Array.isArray(content)) {
      return [];
    }
    
    return content.map(item => 
      this.mapUserResponseToUser(item as UserResponse)
    );
  }

  /**
   * Map UserResponse to User model
   */
  private mapUserResponseToUser(userResponse: UserResponse): User {
    return {
      id: userResponse.id || '',
      firstName: userResponse.firstName || '',
      lastName: userResponse.lastName || '',
      email: userResponse.email || '',
      phone: userResponse.phone,
      whatsappPhone: userResponse.whatsappPhone,
      role: (userResponse.role as any) || 'VIEWER',
      status: (userResponse.status as any) || 'ACTIVE',
      locations: this.mapLocations(userResponse.locations),
      language: (userResponse.language as any) || 'EN',
      permissions: userResponse.permissions || {},
      emailNotifications: userResponse.emailNotifications ?? true,
      whatsappNotifications: userResponse.whatsappNotifications ?? false,
      inAppNotifications: userResponse.inAppNotifications ?? true,
      notificationStartTime: userResponse.notificationStartTime,
      notificationEndTime: userResponse.notificationEndTime,
      lastLogin: this.parseDate(userResponse.lastLogin),
      lastLoginIp: userResponse.lastLoginIp,
      lastPasswordChange: this.parseDate(userResponse.lastPasswordChange),
      failedAttempts: userResponse.failedAttempts || 0,
      createdAt: this.parseDate(userResponse.createdAt) || new Date(),
      createdBy: userResponse.createdBy || 'system',
      updatedAt: this.parseDate(userResponse.updatedAt) || new Date(),
      updatedBy: userResponse.updatedBy || 'system',
      avatar: userResponse.avatar
    };
  }

  /**
   * Map UserStatsResponse to UserStats
   */
  private mapStatsResponseToStats(statsResponse: UserStatsResponse): UserStats {
    return {
      totalActive: statsResponse.totalActive || 0,
      roleBreakdown: {
        admin: statsResponse.roleBreakdown?.admin || 0,
        operator: statsResponse.roleBreakdown?.operator || 0,
        viewer: statsResponse.roleBreakdown?.viewer || 0
      },
      onlineNow: statsResponse.onlineNow || 0,
      last24Hours: statsResponse.last24Hours || 0,
      inactiveOver30Days: statsResponse.inactiveOver30Days || 0,
      securityAlerts: statsResponse.securityAlerts || 0,
      lastYear: statsResponse.lastYear || 0,
    };
  }

  /**
   * Map locations from backend format to Location[]
   */
  private mapLocations(locations: any): Location[] {
    if (!locations || !Array.isArray(locations)) {
      return ['ITALY'];
    }
    
    return locations.map(loc => {
      if (typeof loc === 'string') {
        return loc as Location;
      }
      return (loc.code || loc.id || 'ITALY') as Location;
    });
  }

  /**
   * Parse date string to Date object
   */
  private parseDate(dateString: string | undefined): Date | undefined {
    if (!dateString) return undefined;
    return new Date(dateString);
  }

  /**
   * Centralized error handling
   */
  private handleError(error: any): Observable<never> {
    console.error('UsersService Error:', error);
    return throwError(() => error);
  }
}
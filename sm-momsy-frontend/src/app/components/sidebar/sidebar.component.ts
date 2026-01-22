// src/app/components/sidebar/sidebar.component.ts - UPDATED VERSION
import { Component, OnInit, OnDestroy, HostListener, inject } from '@angular/core';
import { Router, NavigationEnd, RouterModule } from '@angular/router';
import { filter, takeUntil } from 'rxjs/operators';
import { Subject } from 'rxjs';
import { CommonModule } from '@angular/common';
import { SidebarService } from '../../services/sidebar.service';
import { FeatherModule } from 'angular-feather';
import { AuthService } from '../../services/auth.service';
import { User, SystemResource, ResourceAction } from '../../models/user.model';
import { HasPermissionDirective } from '../../directives/has-permission.directive';
import { HasRoleDirective } from '../../directives/has-role.directive';
import { HasRoleAndPermissionDirective } from '../../directives/has-role-and-permission.directive';
import { HasPermissionPipe } from '../../pipe/has-permission.pipe';

interface MenuItem {
  id: string;
  label: string;
  icon: string;
  route: string;
  badge?: number;
  color?: string;
  notification?: boolean;
  requiredPermission?: {
    resource: SystemResource;
    action: ResourceAction;
  };
  requiredRole?: string | string[];
}

interface QuickAction {
  id: string;
  label: string;
  icon: string;
  action: () => void;
  color: string;
  requiredPermission?: {
    resource: SystemResource;
    action: ResourceAction;
  };
  requiredRole?: string | string[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    FeatherModule,
    // HasPermissionDirective,
    // HasPermissionPipe,
    // HasRoleDirective,
    // HasRoleAndPermissionDirective
  ],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss']
})
export class SidebarComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private sidebarService = inject(SidebarService);
  private authService = inject(AuthService);

  isCollapsed = false;
  isMobileOpen = false;
  isMobile = false;
  activeRoute = '';
  currentUser: User | null = null;
  
  private destroy$ = new Subject<void>();

  /**
   * SIMPLIFIED MENU ITEMS based on SM Momsy requirements
   * Following the analysis document structure
   */
  menuItems: MenuItem[] = [
    // Dashboard - Visible to ALL authenticated users
    {
      id: 'dashboard',
      label: 'Dashboard',
      icon: 'home',
      route: '/dashboard',
      color: 'primary',
      requiredRole: ['ADMIN', 'OPERATOR', 'VIEWER'],
      requiredPermission: { resource: 'dashboard', action: 'view' }
    },
    
    // Orders Management - Core functionality
    {
      id: 'orders',
      label: 'Orders',
      icon: 'package',
      route: '/orders',
      badge: 5,
      color: 'success',
      notification: true,
      requiredRole: ['ADMIN', 'OPERATOR', 'VIEWER'],
      requiredPermission: { resource: 'orders', action: 'view' }
    },
    
    // Container Tracking
    {
      id: 'track-container',
      label: 'Track Container',
      icon: 'map-pin',
      route: '/track-container',
      color: 'info',
      requiredRole: ['ADMIN', 'OPERATOR', 'VIEWER'],
      requiredPermission: { resource: 'track_container', action: 'view' }
    },
    
    // Clients Management - Only ADMIN and OPERATOR
    {
      id: 'clients',
      label: 'Clients',
      icon: 'users',
      route: '/clients',
      color: 'warning',
      requiredRole: ['ADMIN', 'OPERATOR'],
      requiredPermission: { resource: 'clients', action: 'view' }
    },
    
    // Products Catalog
    {
      id: 'products',
      label: 'Products',
      icon: 'box',
      route: '/products',
      color: 'primary',
      requiredRole: ['ADMIN', 'OPERATOR'],
      requiredPermission: { resource: 'products', action: 'view' }
    },
    
    // Bills/Invoices Management
    {
      id: 'bills',
      label: 'Bills',
      icon: 'file-text',
      route: '/bills',
      color: 'info',
      requiredRole: ['ADMIN', 'OPERATOR'],
      requiredPermission: { resource: 'bills', action: 'view' }
    },
    
    // User Management - ADMIN only
    {
      id: 'users',
      label: 'Users',
      icon: 'user-check',
      route: '/users',
      color: 'warning',
      requiredPermission: { resource: 'users', action: 'view' },
      requiredRole: 'ADMIN'
    },
    
    // User Management - ADMIN only
    {
      id: 'audit',
      label: 'Audit',
      icon: 'activity',
      route: '/audit',
      color: 'warning',
      requiredPermission: { resource: 'audit', action: 'view' },
      requiredRole: 'ADMIN'
    }
  ];

  /**
   * QUICK ACTIONS for mobile - Simplified
   */
  quickActions: QuickAction[] = [
    {
      id: 'new-order',
      label: 'Create Order',
      icon: 'plus-circle',
      color: 'primary',
      action: () => this.createNewOrder(),
      requiredPermission: { resource: 'orders', action: 'create' }
    },
    {
      id: 'track-container',
      label: 'Track Container',
      icon: 'map-pin',
      color: 'info',
      action: () => this.trackContainer(),
      requiredPermission: { resource: 'track_container', action: 'view' }
    },
    {
      id: 'new-client',
      label: 'Add Client',
      icon: 'user-plus',
      color: 'success',
      action: () => this.createNewClient(),
      requiredPermission: { resource: 'clients', action: 'create' },
      requiredRole: ['ADMIN', 'OPERATOR']
    }
  ];

  @HostListener('window:resize', ['$event'])
  onResize(): void {
    this.checkIfMobile();
  }

  ngOnInit(): void {
    this.checkIfMobile();
    this.setupSubscriptions();
    this.activeRoute = this.router.url;
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private setupSubscriptions(): void {
    this.sidebarService.collapsed$
      .pipe(takeUntil(this.destroy$))
      .subscribe(collapsed => this.isCollapsed = collapsed);

    this.sidebarService.mobileOpen$
      .pipe(takeUntil(this.destroy$))
      .subscribe(mobileOpen => this.isMobileOpen = mobileOpen);

    this.authService.currentUser$
      .pipe(takeUntil(this.destroy$))
      .subscribe(user => this.currentUser = user);

    this.router.events
      .pipe(
        filter(event => event instanceof NavigationEnd),
        takeUntil(this.destroy$)
      )
      .subscribe((event: NavigationEnd) => {
        this.activeRoute = event.url;
      });
  }

  private checkIfMobile(): void {
    const wasMobile = this.isMobile;
    this.isMobile = window.innerWidth < 768;

    if (wasMobile && !this.isMobile) {
      this.sidebarService.closeMobile();
    }
  }

  toggleSidebar(): void {
    if (this.isMobile) {
      this.sidebarService.toggleMobile();
    } else {
      this.sidebarService.toggle();
    }
  }

  navigateTo(route: string): void {
    this.router.navigate([route]);
    if (this.isMobileOpen) {
      this.sidebarService.closeMobile();
    }
  }

  navigateToProfile(): void {
    this.router.navigate(['/profile']);
    if (this.isMobileOpen) {
      this.sidebarService.closeMobile();
    }
  }

  logout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  isActive(route: string): boolean {
    return this.activeRoute.startsWith(route);
  }

  // Hybrid check method - checks BOTH role AND permission
  hasRoleAndPermission(item: MenuItem | QuickAction): boolean {
    return this.hasRole(item) && this.hasPermission(item);
  }

  // Check permissions
  hasPermission(item: MenuItem | QuickAction): boolean {
    if (!item.requiredPermission) {
      return true;
    }
    return this.authService.hasPermission(
      item.requiredPermission.resource,
      item.requiredPermission.action
    );
  }

  // Check roles
  hasRole(item: MenuItem | QuickAction): boolean {
    if (!item.requiredRole) {
      return true;
    }
    if (Array.isArray(item.requiredRole)) {
      return this.authService.hasRoles(item.requiredRole as any);
    }
    return this.authService.hasRole(item.requiredRole as any);
  }

  // Filtered items using the hybrid check
  get visibleMenuItems(): MenuItem[] {
    return this.menuItems.filter(item => this.hasRoleAndPermission(item));
  }

  get visibleQuickActions(): QuickAction[] {
    return this.quickActions.filter(action => this.hasRoleAndPermission(action));
  }

  get userInitials(): string {
    if (!this.currentUser) {
      return 'SM';
    }
    const firstInitial = this.currentUser.firstName ? this.currentUser.firstName.charAt(0) : '';
    const lastInitial = this.currentUser.lastName ? this.currentUser.lastName.charAt(0) : '';
    return (firstInitial + lastInitial).toUpperCase();
  }

  get userFullName(): string {
    if (!this.currentUser) {
      return 'User';
    }
    return `${this.currentUser.firstName} ${this.currentUser.lastName}`;
  }

  get userLocations(): string {
    if (!this.currentUser || !this.currentUser.locations.length) {
      return '';
    }
    return this.currentUser.locations.join(', ');
  }

  get isAdmin(): boolean {
    return this.authService.hasRole('ADMIN');
  }

  get isOperator(): boolean {
    return this.authService.hasRole('OPERATOR');
  }

  get isViewer(): boolean {
    return this.authService.hasRole('VIEWER');
  }

  // Quick Actions Methods
  private createNewOrder(): void {
    this.router.navigate(['/orders/new']);
    if (this.isMobileOpen) {
      this.sidebarService.closeMobile();
    }
  }

  private trackContainer(): void {
    this.router.navigate(['/track-container']);
    if (this.isMobileOpen) {
      this.sidebarService.closeMobile();
    }
  }

  private createNewClient(): void {
    this.router.navigate(['/clients/new']);
    if (this.isMobileOpen) {
      this.sidebarService.closeMobile();
    }
  }

  // TrackBy functions
  trackByMenuItem(index: number, item: MenuItem): string {
    return item.id;
  }

  trackByLocation(index: number, location: string): string {
    return location;
  }

  trackByQuickAction(index: number, action: QuickAction): string {
    return action.id;
  }
}
// src/app/guards/auth.guard.ts - UPDATED VERSION
import { Injectable } from '@angular/core';
import { 
  CanActivate, 
  Router, 
  UrlTree, 
  ActivatedRouteSnapshot,
  RouterStateSnapshot 
} from '@angular/router';
import { Observable } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { SystemResource, ResourceAction, UserRole } from '../models/user.model';

@Injectable({
  providedIn: 'root'
})
export class AuthGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  canActivate(
    route: ActivatedRouteSnapshot,
    state: RouterStateSnapshot
  ): Observable<boolean | UrlTree> | Promise<boolean | UrlTree> | boolean | UrlTree {
    
    // Step 1: Check authentication
    if (!this.authService.isAuthenticated()) {
      console.log('[AuthGuard] User not authenticated, redirecting to login');
      // Save attempted URL for redirect after login
      sessionStorage.setItem('redirectUrl', state.url);
      return this.router.createUrlTree(['/login']);
    }

    const currentUser = this.authService.getCurrentUser();
    if (!currentUser) {
      console.log('[AuthGuard] No current user found, redirecting to login');
      return this.router.createUrlTree(['/login']);
    }

    console.log(`[AuthGuard] Checking access for user: ${currentUser.email} (${currentUser.role})`);
    console.log(`[AuthGuard] Route: ${state.url}`);

    // CRITICAL: Find the actual child route with data
    const targetRoute = this.getDeepestChildRoute(route);
    
    console.log('[AuthGuard] Route data:', targetRoute.data);

    // Step 2: Check required roles
    const requiredRoles = targetRoute.data['roles'] as UserRole[];
    if (requiredRoles && requiredRoles.length > 0) {
      const hasRole = this.authService.hasRoles(requiredRoles);
      
      if (!hasRole) {
        console.log(`[AuthGuard] Access denied - Required roles: ${requiredRoles.join(', ')}, User role: ${currentUser.role}`);
        return this.router.createUrlTree(['/403'], {
          queryParams: {
            reason: 'insufficient_role',
            required: requiredRoles.join(','),
            current: currentUser.role
          }
        });
      }
      
      console.log(`[AuthGuard] Role check passed: User has one of [${requiredRoles.join(', ')}]`);
    }

    // Step 3: Check required permissions
    const requiredPermissions = targetRoute.data['permissions'] as {
      resource: SystemResource;
      action: ResourceAction;
    }[];

    if (requiredPermissions && requiredPermissions.length > 0) {
      const hasAllPermissions = this.authService.hasAllPermissions(requiredPermissions);
      
      if (!hasAllPermissions) {
        const missingPermissions = requiredPermissions.filter(
          p => !this.authService.hasPermission(p.resource, p.action)
        );
        
        console.log('[AuthGuard] Access denied - Missing permissions:');
        missingPermissions.forEach(p => {
          console.log(`  - ${p.resource}.${p.action}`);
        });
        
        return this.router.createUrlTree(['/403'], {
          queryParams: {
            reason: 'insufficient_permissions',
            missing: missingPermissions.map(p => `${p.resource}.${p.action}`).join(',')
          }
        });
      }
      
      console.log(`[AuthGuard] Permission check passed: User has all required permissions`);
    }

    // Step 4: All checks passed
    console.log(`[AuthGuard] Access granted for ${state.url}`);
    return true;
  }

  /**
   * Helper method to get the deepest child route
   * This is needed because when using parent layouts, the guard runs on parent
   * but we need to check the child route's data
   */
  private getDeepestChildRoute(route: ActivatedRouteSnapshot): ActivatedRouteSnapshot {
    let deepestRoute = route;
    
    // Traverse down to find the deepest child with actual data
    while (deepestRoute.firstChild) {
      deepestRoute = deepestRoute.firstChild;
    }
    
    // If the deepest route has no data, check parent routes
    if (!deepestRoute.data || Object.keys(deepestRoute.data).length === 0) {
      // Go back up looking for data
      let current: ActivatedRouteSnapshot | null = deepestRoute;
      while (current && (!current.data || Object.keys(current.data).length === 0)) {
        current = current.parent;
      }
      if (current) {
        deepestRoute = current;
      }
    }
    
    return deepestRoute;
  }
}
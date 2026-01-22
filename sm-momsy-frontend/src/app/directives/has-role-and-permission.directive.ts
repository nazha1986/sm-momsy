// src/app/directives/has-role-and-permission.directive.ts
import {
  Directive,
  Input,
  OnInit,
  OnDestroy,
  TemplateRef,
  ViewContainerRef
} from '@angular/core';
import { AuthService } from '../services/auth.service';
import { UserRole, SystemResource, ResourceAction } from '../models/user.model';
import { Subject, takeUntil } from 'rxjs';

/**
 * Directive ibrida per verificare sia ruolo che permesso
 * L'elemento viene mostrato SOLO se l'utente ha il ruolo richiesto E il permesso richiesto
 * 
 * @example
 * <!-- Single role and permission -->
<!-- ✅ Singola azione (come prima) -->
<button *hasRoleAndPermission="{
  roles: ['ADMIN', 'OPERATOR'], 
  resource: 'track_container', 
  action: 'create'
}">
  New Tracking
</button>

<!-- ✅ Multiple azioni (OR logic - basta averne una) -->
<button *hasRoleAndPermission="{
  roles: ['ADMIN', 'OPERATOR'], 
  resource: 'track_container', 
  actions: ['create', 'edit']
}">
  Manage Tracking
</button>

<!-- ✅ Solo view -->
<div *hasRoleAndPermission="{
  roles: ['ADMIN', 'OPERATOR', 'VIEWER'], 
  resource: 'orders', 
  action: 'view'
}">
  Order List
</div>

<!-- ✅ Edit OR Delete -->
<button *hasRoleAndPermission="{
  role: 'ADMIN', 
  resource: 'users', 
  actions: ['edit', 'delete']
}">
  Manage User
</button>
 */
@Directive({
  selector: '[hasRoleAndPermission]',
  standalone: true
})
export class HasRoleAndPermissionDirective implements OnInit, OnDestroy {
  private roles: UserRole[] = [];
  private resource!: SystemResource;
  private actions: ResourceAction[] = []; // ✅ Array invece di singolo
  private destroy$ = new Subject<void>();

  constructor(
    private templateRef: TemplateRef<any>,
    private viewContainer: ViewContainerRef,
    private authService: AuthService
  ) {}

  @Input() set hasRoleAndPermission(config: {
    role?: UserRole;
    roles?: UserRole[];
    resource: SystemResource;
    action?: ResourceAction;      // ✅ Singola azione
    actions?: ResourceAction[];   // ✅ Array di azioni
  }) {
    // Handle roles
    if (config.role) {
      this.roles = [config.role];
    } else if (config.roles) {
      this.roles = config.roles;
    }
    
    this.resource = config.resource;
    
    // ✅ Handle both single action and multiple actions
    if (config.action) {
      this.actions = [config.action];
    } else if (config.actions) {
      this.actions = config.actions;
    }
    
    this.updateView();
  }

  ngOnInit() {
    this.authService.currentUser$
      .pipe(takeUntil(this.destroy$))
      .subscribe(() => this.updateView());
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private updateView() {
    const hasRequiredRole = this.checkRole();
    const hasRequiredPermission = this.checkPermission();
    const shouldShow = hasRequiredRole && hasRequiredPermission;

    // ✅ Pulisci sempre prima
    this.viewContainer.clear();
    
    // ✅ Poi ricrea solo se necessario
    if (shouldShow) {
      this.viewContainer.createEmbeddedView(this.templateRef);
    }
  }

  private checkRole(): boolean {
    if (this.roles.length === 0) {
      return true;
    }
    return this.authService.hasRoles(this.roles);
  }

  private checkPermission(): boolean {
    if (this.actions.length === 0) {
      return true;
    }
    
    // ✅ L'utente deve avere ALMENO UNA delle azioni richieste (OR logic)
    return this.actions.some(action => 
      this.authService.hasPermission(this.resource, action)
    );
  }
}
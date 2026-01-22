// src/app/app.routes.ts - UPDATED VERSION
import { Routes } from '@angular/router';
import { MainLayoutComponent } from './components/main-layout/main-layout.component';
import { AuthGuard } from './guards/auth.guard';
import { GuestGuard } from './guards/guest.guard';
import { Error403Component } from './components/pages/error/error-403.component';
import { Error404Component } from './components/pages/error/error-404.component';
import { Error500Component } from './components/pages/error/error-500.component';
import { Error503Component } from './components/pages/error/error-503.components';

export const routes: Routes = [
  // Public routes - accessible only to NON-authenticated users
  {
    path: 'login',
    canActivate: [GuestGuard],
    loadComponent: () => import('./components/login/login.component')
      .then(c => c.LoginComponent)
  },
  {
    path: 'recover-password',
    canActivate: [GuestGuard],
    loadComponent: () => import('./components/recover-password/recover-password.component')
      .then(c => c.RecoverPasswordComponent)
  },
  {
    path: 'reset-password',
    canActivate: [GuestGuard],
    loadComponent: () => import('./components/reset-password/reset-password.component')
      .then(c => c.ResetPasswordComponent)
  },
  
  // UI Elements page (public for testing - remove in production)
  {
    path: 'ui-elements',
    loadComponent: () => import('./components/ui-elements/ui-elements.component')
      .then(c => c.UiElementsComponent)
  },

  // Protected routes - main application
  {
    path: '',
    component: MainLayoutComponent,
    canActivate: [AuthGuard], // Guard on parent
    children: [
      // Dashboard - All authenticated users (ADMIN, OPERATOR, VIEWER)
      {
        path: 'dashboard',
        canActivate: [AuthGuard], // Guard also on child
        loadComponent: () => import('./components/dashboard/dashboard.component')
          .then(c => c.DashboardComponent),
        data: {
          roles: ['ADMIN', 'OPERATOR', 'VIEWER'],
          permissions: [{ resource: 'dashboard', action: 'view' }]
        }
      },

      // Profile - All authenticated users
      {
        path: 'profile',
        canActivate: [AuthGuard],
        loadComponent: () => import('./components/pages/profile/profile.component')
          .then(c => c.ProfileComponent),
        data: {
          roles: ['ADMIN', 'OPERATOR', 'VIEWER'],
          permissions: [{ resource: 'profile', action: 'view' }]
        }
      },

      // Orders - All authenticated users can view
      {
        path: 'orders',
        canActivate: [AuthGuard],
        loadComponent: () => import('./components/pages/orders/orders.component')
          .then(c => c.OrdersComponent),
        data: {
          roles: ['ADMIN', 'OPERATOR', 'VIEWER'],
          permissions: [{ resource: 'orders', action: 'view' }]
        }
      },
      // {
      //   path: 'orders/new',
      //   canActivate: [AuthGuard],
      //   loadComponent: () => import('./components/pages/orders/order-form.component')
      //     .then(c => c.OrderFormComponent),
      //   data: {
      //     roles: ['ADMIN', 'OPERATOR'],
      //     permissions: [{ resource: 'orders', action: 'create' }]
      //   }
      // },
      // {
      //   path: 'orders/:id',
      //   canActivate: [AuthGuard],
      //   loadComponent: () => import('./components/pages/orders/order-detail.component')
      //     .then(c => c.OrderDetailComponent),
      //   data: {
      //     roles: ['ADMIN', 'OPERATOR', 'VIEWER'],
      //     permissions: [{ resource: 'orders', action: 'view' }]
      //   }
      // },

      { 
        path: 'track-container/:trackingId',  // ✅ Nuovo: con parametro
        canActivate: [AuthGuard], 
        loadComponent: () => import('./components/pages/track-container/track-container.component')
          .then(c => c.TrackContainerComponent),
        data: { 
          roles: ['ADMIN', 'OPERATOR', 'VIEWER'], 
          permissions: [{ resource: 'track_container', action: 'view' }] 
        }
      },

      // Track Container - Base route (senza ID)
      { 
        path: 'track-container',  // ✅ Mantieni anche questa per navigazione normale
        canActivate: [AuthGuard], 
        loadComponent: () => import('./components/pages/track-container/track-container.component')
          .then(c => c.TrackContainerComponent),
        data: { 
          roles: ['ADMIN', 'OPERATOR', 'VIEWER'], 
          permissions: [{ resource: 'track_container', action: 'view' }] 
        }
      },

      // Clients Management - ADMIN and OPERATOR only
      {
        path: 'clients',
        canActivate: [AuthGuard],
        loadComponent: () => import('./components/pages/clients/clients.component')
          .then(c => c.ClientsComponent),
        data: {
          roles: ['ADMIN', 'OPERATOR'],
          permissions: [{ resource: 'clients', action: 'view' }]
        }
      },

      // Products Catalog - ADMIN and OPERATOR
      {
        path: 'products',
        canActivate: [AuthGuard],
        loadComponent: () => import('./components/pages/products/products.component')
          .then(c => c.ProductsComponent),
        data: {
          roles: ['ADMIN', 'OPERATOR'],
          permissions: [{ resource: 'products', action: 'view' }]
        }
      },

      // Bills/Invoices - ADMIN and OPERATOR
      {
        path: 'bills',
        canActivate: [AuthGuard],
        loadComponent: () => import('./components/pages/bills/bills.component')
          .then(c => c.BillsComponent),
        data: {
          roles: ['ADMIN', 'OPERATOR'],
          permissions: [{ resource: 'bills', action: 'view' }]
        }
      },

      // User Management - ADMIN only
      {
        path: 'users',
        canActivate: [AuthGuard],
        loadComponent: () => import('./components/pages/users/users.component')
          .then(c => c.UsersComponent),
        data: {
          roles: ['ADMIN'],
          permissions: [{ resource: 'users', action: 'view' }]
        }
      },

      // Audit - ADMIN only
      {
        path: 'audit',
        canActivate: [AuthGuard],
        loadComponent: () => import('./components/pages/audit/audit.component')
          .then(c => c.AuditComponent),
        data: {
          roles: ['ADMIN'],
          permissions: [{ resource: 'audit', action: 'view' }]
        }
      },


      // Default redirect
      {
        path: '',
        redirectTo: '/dashboard',
        pathMatch: 'full'
      }
    ]
  },

  // Error pages
  {
    path: '403',
    component: Error403Component
  },
  {
    path: '404',
    component: Error404Component
  },
  {
    path: '500',
    component: Error500Component
  },
  {
    path: '503',
    component: Error503Component
  },

  // Wildcard route - 404 for undefined paths
  {
    path: '**',
    component: Error404Component
  }
];
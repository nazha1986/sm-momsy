// src/app/components/mobile-fab/mobile-fab.component.ts
import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FeatherModule } from 'angular-feather';
import { Subject } from 'rxjs';
import { filter, takeUntil } from 'rxjs/operators';

interface FabAction {
  id: string;
  label: string;
  icon: string;
  color: string;
  action: () => void;
}

@Component({
  selector: 'app-mobile-fab',
  standalone: true,
  imports: [CommonModule, FeatherModule],
  templateUrl: './mobile-fab.component.html',
  styleUrls: ['./mobile-fab.component.scss']
})
export class MobileFabComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private destroy$ = new Subject<void>();

  isExpanded = false;
  isHidden = false;
  rippleActive = false;
  currentRoute = '';

  fabActions: FabAction[] = [
    {
      id: 'new-order',
      label: 'Nuovo Ordine',
      icon: 'plus-circle',
      color: 'primary',
      action: () => this.createNewOrder()
    },
    {
      id: 'track-container',
      label: 'Track Container',
      icon: 'map-pin',
      color: 'info',
      action: () => this.trackContainer()
    }
  ];

  ngOnInit(): void {
    this.currentRoute = this.router.url;
    this.router.events
      .pipe(
        filter(event => event instanceof NavigationEnd),
        takeUntil(this.destroy$)
      )
      .subscribe((event: NavigationEnd) => {
        this.currentRoute = event.url;
        this.checkIfShouldHide(event.url);
        this.closeFab(); // Close FAB on route change
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  toggleFab(): void {
    this.isExpanded = !this.isExpanded;
    this.triggerRipple();
  }

  closeFab(): void {
    this.isExpanded = false;
  }

  executeAction(action: FabAction): void {
    this.triggerRipple();
    action.action();
    this.closeFab();
  }

  private triggerRipple(): void {
    this.rippleActive = true;
    setTimeout(() => {
      this.rippleActive = false;
    }, 300);
  }

  private checkIfShouldHide(url: string): void {
    // Hide FAB on certain routes
    const hiddenRoutes = ['/login', '/recover-password'];
    this.isHidden = hiddenRoutes.some(route => url.startsWith(route));
  }

  // Action methods
  private createNewOrder(): void {
    this.router.navigate(['/orders/new']);
  }

  private trackContainer(): void {
    this.router.navigate(['/track-container']);
  }

  trackByAction(index: number, action: FabAction): string {
    return action.id;
  }
}
// src/app/components/mobile-bottom-nav/mobile-bottom-nav.component.ts
import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FeatherModule } from 'angular-feather';
import { Subject } from 'rxjs';
import { filter, takeUntil } from 'rxjs/operators';

interface BottomNavItem {
  id: string;
  label: string;
  icon: string;
  route: string;
  badge?: number;
  notification?: boolean;
}

@Component({
  selector: 'app-mobile-bottom-nav',
  standalone: true,
  imports: [CommonModule, FeatherModule],
  templateUrl: './mobile-bottom-nav.component.html',
  styleUrls: ['./mobile-bottom-nav.component.scss']
})
export class MobileBottomNavComponent implements OnInit, OnDestroy {
  private router = inject(Router);
  private destroy$ = new Subject<void>();

  activeRoute = '';
  isHidden = false;

  navItems: BottomNavItem[] = [
    {
      id: 'dashboard',
      label: 'Home',
      icon: 'home',
      route: '/dashboard'
    },
    {
      id: 'orders',
      label: 'Ordini',
      icon: 'package',
      route: '/orders',
      badge: 5,
      notification: true
    },
    {
      id: 'track-container',
      label: 'Track',
      icon: 'map-pin',
      route: '/track-container'
    },
    {
      id: 'profile',
      label: 'Profilo',
      icon: 'user',
      route: '/profile'
    }
  ];

  ngOnInit(): void {
    this.activeRoute = this.router.url;
    this.router.events
      .pipe(
        filter(event => event instanceof NavigationEnd),
        takeUntil(this.destroy$)
      )
      .subscribe((event: NavigationEnd) => {
        this.activeRoute = event.url;
        this.checkIfShouldHide(event.url);
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  navigateTo(route: string): void {
    this.router.navigate([route]);
  }

  isActive(route: string): boolean {
    return this.activeRoute.startsWith(route);
  }

  trackByItem(index: number, item: BottomNavItem): string {
    return item.id;
  }

  private checkIfShouldHide(url: string): void {
    // Hide bottom nav on login, recover-password, etc.
    const hiddenRoutes = ['/login', '/recover-password'];
    this.isHidden = hiddenRoutes.some(route => url.startsWith(route));
  }
}
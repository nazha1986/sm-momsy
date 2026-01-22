// ==================================================
// SIDEBAR SERVICE
// ==================================================

// services/sidebar.service.ts
import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SidebarService {
  private collapsedSubject = new BehaviorSubject<boolean>(false);
  private mobileOpenSubject = new BehaviorSubject<boolean>(false);
  
  public collapsed$ = this.collapsedSubject.asObservable();
  public mobileOpen$ = this.mobileOpenSubject.asObservable();

  constructor() {
    // Load collapsed state from localStorage
    const savedState = localStorage.getItem('sidebar_collapsed');
    if (savedState) {
      this.collapsedSubject.next(JSON.parse(savedState));
    }
  }

  toggle(): void {
    const currentState = this.collapsedSubject.value;
    const newState = !currentState;
    
    this.collapsedSubject.next(newState);
    localStorage.setItem('sidebar_collapsed', JSON.stringify(newState));
  }

  toggleMobile(): void {
    const currentState = this.mobileOpenSubject.value;
    this.mobileOpenSubject.next(!currentState);
  }

  closeMobile(): void {
    this.mobileOpenSubject.next(false);
  }

  isCollapsed(): boolean {
    return this.collapsedSubject.value;
  }

  isMobileOpen(): boolean {
    return this.mobileOpenSubject.value;
  }
}

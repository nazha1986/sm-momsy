// src/app/services/mobile-experience.service.ts
import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, fromEvent, merge } from 'rxjs';
import { debounceTime, distinctUntilChanged, map } from 'rxjs/operators';
import { PWAService } from './pwa.service';

export interface DeviceInfo {
  isMobile: boolean;
  isTablet: boolean;
  isDesktop: boolean;
  isPWA: boolean;
  hasNotch: boolean;
  supportsVibration: boolean;
  platform: string;
}

export interface ScrollState {
  isScrollingDown: boolean;
  isScrollingUp: boolean;
  scrollPosition: number;
  isAtTop: boolean;
  isAtBottom: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class MobileExperienceService {
  private pwaService = inject(PWAService);

  // Device detection
  private deviceInfoSubject = new BehaviorSubject<DeviceInfo>(this.detectDevice());
  public deviceInfo$ = this.deviceInfoSubject.asObservable();

  // Scroll management
  private scrollStateSubject = new BehaviorSubject<ScrollState>({
    isScrollingDown: false,
    isScrollingUp: false,
    scrollPosition: 0,
    isAtTop: true,
    isAtBottom: false
  });
  public scrollState$ = this.scrollStateSubject.asObservable();

  // UI state management
  private showMobileHeaderSubject = new BehaviorSubject<boolean>(true);
  public showMobileHeader$ = this.showMobileHeaderSubject.asObservable();

  private lastScrollPosition = 0;
  private scrollThreshold = 10;

  constructor() {
    this.initializeScrollListener();
    this.initializeResizeListener();
    this.initializeOrientationListener();
  }

  private detectDevice(): DeviceInfo {
    const userAgent = navigator.userAgent.toLowerCase();
    const isMobile = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini/i.test(userAgent);
    const isTablet = /(ipad|tablet|(android(?!.*mobile))|(windows(?!.*phone)(.*touch))|kindle|playbook|silk|(puffin(?!.*(IP|AP|WP))))/.test(userAgent);
    const isDesktop = !isMobile && !isTablet;
    const isPWA = this.pwaService.isPWAStandalone();
    
    // Detect notch (simplified detection)
    const hasNotch = 'CSS' in window && CSS.supports('padding-top: env(safe-area-inset-top)');
    
    // Vibration support
    const supportsVibration = 'vibrate' in navigator;
    
    // Platform detection
    let platform = 'unknown';
    if (userAgent.includes('android')) platform = 'android';
    else if (userAgent.includes('iphone') || userAgent.includes('ipad')) platform = 'ios';
    else if (userAgent.includes('windows')) platform = 'windows';
    else if (userAgent.includes('mac')) platform = 'macos';
    else if (userAgent.includes('linux')) platform = 'linux';

    return {
      isMobile,
      isTablet,
      isDesktop,
      isPWA,
      hasNotch,
      supportsVibration,
      platform
    };
  }

  private initializeScrollListener(): void {
    fromEvent(window, 'scroll')
      .pipe(
        debounceTime(10),
        map(() => this.calculateScrollState()),
        distinctUntilChanged((prev, curr) => 
          prev.isScrollingDown === curr.isScrollingDown &&
          prev.isScrollingUp === curr.isScrollingUp &&
          prev.isAtTop === curr.isAtTop &&
          prev.isAtBottom === curr.isAtBottom
        )
      )
      .subscribe(scrollState => {
        this.scrollStateSubject.next(scrollState);
        this.updateMobileHeaderVisibility(scrollState);
      });
  }

  private initializeResizeListener(): void {
    fromEvent(window, 'resize')
      .pipe(debounceTime(250))
      .subscribe(() => {
        this.deviceInfoSubject.next(this.detectDevice());
      });
  }

  private initializeOrientationListener(): void {
    fromEvent(window, 'orientationchange')
      .pipe(debounceTime(500))
      .subscribe(() => {
        this.deviceInfoSubject.next(this.detectDevice());
        // Reset header visibility on orientation change
        this.showMobileHeaderSubject.next(true);
      });
  }

  private calculateScrollState(): ScrollState {
    const scrollPosition = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
    const documentHeight = Math.max(
      document.body.scrollHeight,
      document.body.offsetHeight,
      document.documentElement.clientHeight,
      document.documentElement.scrollHeight,
      document.documentElement.offsetHeight
    );
    const windowHeight = window.innerHeight;
    
    const isScrollingDown = scrollPosition > this.lastScrollPosition && scrollPosition > this.scrollThreshold;
    const isScrollingUp = scrollPosition < this.lastScrollPosition;
    const isAtTop = scrollPosition <= this.scrollThreshold;
    const isAtBottom = scrollPosition + windowHeight >= documentHeight - 10;

    this.lastScrollPosition = scrollPosition;

    return {
      isScrollingDown,
      isScrollingUp,
      scrollPosition,
      isAtTop,
      isAtBottom
    };
  }

  private updateMobileHeaderVisibility(scrollState: ScrollState): void {
    const deviceInfo = this.deviceInfoSubject.value;
    
    if (!deviceInfo.isMobile) {
      this.showMobileHeaderSubject.next(false);
      return;
    }

    // Show header when scrolling up, hide when scrolling down
    if (scrollState.isAtTop) {
      this.showMobileHeaderSubject.next(true);
    } else if (scrollState.isScrollingUp) {
      this.showMobileHeaderSubject.next(true);
    } else if (scrollState.isScrollingDown) {
      this.showMobileHeaderSubject.next(false);
    }
  }

  // Public API methods
  public isMobile(): boolean {
    return this.deviceInfoSubject.value.isMobile;
  }

  public isTablet(): boolean {
    return this.deviceInfoSubject.value.isTablet;
  }

  public isDesktop(): boolean {
    return this.deviceInfoSubject.value.isDesktop;
  }

  public isPWA(): boolean {
    return this.deviceInfoSubject.value.isPWA;
  }

  public hasNotch(): boolean {
    return this.deviceInfoSubject.value.hasNotch;
  }

  public getPlatform(): string {
    return this.deviceInfoSubject.value.platform;
  }

  public vibrate(pattern: number | number[]): boolean {
    const deviceInfo = this.deviceInfoSubject.value;
    
    if (!deviceInfo.supportsVibration) {
      return false;
    }

    try {
      navigator.vibrate(pattern);
      return true;
    } catch (error) {
      console.warn('Vibration failed:', error);
      return false;
    }
  }

  public hapticFeedback(type: 'light' | 'medium' | 'heavy' = 'medium'): boolean {
    const patterns = {
      light: 50,
      medium: 100,
      heavy: 200
    };

    return this.vibrate(patterns[type]);
  }

  // Force show/hide mobile header
  public showMobileHeader(): void {
    this.showMobileHeaderSubject.next(true);
  }

  public hideMobileHeader(): void {
    this.showMobileHeaderSubject.next(false);
  }

  // Scroll to top with smooth behavior
  public scrollToTop(smooth: boolean = true): void {
    window.scrollTo({
      top: 0,
      behavior: smooth ? 'smooth' : 'auto'
    });
  }

  // Check if element is in viewport
  public isInViewport(element: HTMLElement): boolean {
    const rect = element.getBoundingClientRect();
    return (
      rect.top >= 0 &&
      rect.left >= 0 &&
      rect.bottom <= (window.innerHeight || document.documentElement.clientHeight) &&
      rect.right <= (window.innerWidth || document.documentElement.clientWidth)
    );
  }

  // Safe area insets (for devices with notches)
  public getSafeAreaInsets(): { top: number; bottom: number; left: number; right: number } {
    const computedStyle = getComputedStyle(document.documentElement);
    
    return {
      top: parseInt(computedStyle.getPropertyValue('env(safe-area-inset-top)') || '0'),
      bottom: parseInt(computedStyle.getPropertyValue('env(safe-area-inset-bottom)') || '0'),
      left: parseInt(computedStyle.getPropertyValue('env(safe-area-inset-left)') || '0'),
      right: parseInt(computedStyle.getPropertyValue('env(safe-area-inset-right)') || '0')
    };
  }

  // Check if running in full screen mode
  public isFullscreen(): boolean {
    return !!(
      document.fullscreenElement ||
      (document as any).webkitFullscreenElement ||
      (document as any).mozFullScreenElement ||
      (document as any).msFullscreenElement
    );
  }

  // Request full screen (useful for PWA)
  public async requestFullscreen(element: HTMLElement = document.documentElement): Promise<boolean> {
    try {
      if (element.requestFullscreen) {
        await element.requestFullscreen();
      } else if ((element as any).webkitRequestFullscreen) {
        await (element as any).webkitRequestFullscreen();
      } else if ((element as any).mozRequestFullScreen) {
        await (element as any).mozRequestFullScreen();
      } else if ((element as any).msRequestFullscreen) {
        await (element as any).msRequestFullscreen();
      } else {
        return false;
      }
      return true;
    } catch (error) {
      console.warn('Fullscreen request failed:', error);
      return false;
    }
  }

  // Exit full screen
  public async exitFullscreen(): Promise<boolean> {
    try {
      if (document.exitFullscreen) {
        await document.exitFullscreen();
      } else if ((document as any).webkitExitFullscreen) {
        await (document as any).webkitExitFullscreen();
      } else if ((document as any).mozCancelFullScreen) {
        await (document as any).mozCancelFullScreen();
      } else if ((document as any).msExitFullscreen) {
        await (document as any).msExitFullscreen();
      } else {
        return false;
      }
      return true;
    } catch (error) {
      console.warn('Exit fullscreen failed:', error);
      return false;
    }
  }
}
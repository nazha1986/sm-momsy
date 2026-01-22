// src/app/components/shared/error-page/error-page.component.ts
import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';

export interface ErrorConfig {
  code: '403' | '404' | '500' | '503';
  title: string;
  message: string;
  illustration: 'forbidden' | 'notFound' | 'serverError';
  showHomeButton?: boolean;
  showBackButton?: boolean;
  customActionLabel?: string;
  customActionRoute?: string;
}

@Component({
  selector: 'app-error-page',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './error-page.component.html',
  styleUrls: ['./error-page.component.scss']
})
export class ErrorPageComponent {
  @Input() config!: ErrorConfig;

  constructor(private router: Router) {}

  goBack(): void {
    window.history.back();
  }

  goHome(): void {
    this.router.navigate(['/']);
  }

  customAction(): void {
    if (this.config.customActionRoute) {
      this.router.navigate([this.config.customActionRoute]);
    }
  }

  getIllustrationClass(): string {
    return `error-illustration--${this.config.illustration}`;
  }

  getErrorClass(): string {
    return `error-page--${this.config.code}`;
  }
}
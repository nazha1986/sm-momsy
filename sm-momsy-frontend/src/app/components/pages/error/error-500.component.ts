// src/app/components/pages/error/error-500.component.ts
import { Component } from '@angular/core';
import { ErrorPageComponent, ErrorConfig } from '../../shared/error-page/error-page.component';

@Component({
  selector: 'app-error-500',
  standalone: true,
  imports: [ErrorPageComponent],
  template: `<app-error-page [config]="errorConfig"></app-error-page>`
})
export class Error500Component {
  errorConfig: ErrorConfig = {
    code: '500',
    title: 'Internal Server Error',
    message: 'Oops! Something went wrong on our end. We\'re working to fix the issue. Please try again later.',
    illustration: 'serverError',
    showHomeButton: true,
    showBackButton: false,
    customActionLabel: 'Contact Support',
    customActionRoute: '/support'
  };
}
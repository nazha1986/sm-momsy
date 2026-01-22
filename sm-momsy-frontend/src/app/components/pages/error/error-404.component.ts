// src/app/components/pages/error/error-404.component.ts
import { Component } from '@angular/core';
import { ErrorPageComponent, ErrorConfig } from '../../shared/error-page/error-page.component';

@Component({
  selector: 'app-error-404',
  standalone: true,
  imports: [ErrorPageComponent],
  template: `<app-error-page [config]="errorConfig"></app-error-page>`
})
export class Error404Component {
  errorConfig: ErrorConfig = {
    code: '404',
    title: 'Page Not Found',
    message: 'The page you\'re looking for doesn\'t exist or has been moved. Let\'s get you back on track.',
    illustration: 'notFound',
    showHomeButton: true,
    showBackButton: true
  };
}
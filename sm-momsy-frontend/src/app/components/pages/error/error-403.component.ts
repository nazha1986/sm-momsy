// src/app/components/pages/error/error-403.component.ts
import { Component } from '@angular/core';
import { ErrorPageComponent, ErrorConfig } from '../../shared/error-page/error-page.component';

@Component({
  selector: 'app-error-403',
  standalone: true,
  imports: [ErrorPageComponent],
  template: `<app-error-page [config]="errorConfig"></app-error-page>`
})
export class Error403Component {
  errorConfig: ErrorConfig = {
    code: '403',
    title: 'Access Forbidden',
    message: 'Sorry, you don\'t have permission to access this resource. Please contact your administrator if you believe this is a mistake.',
    illustration: 'forbidden',
    showHomeButton: true,
    showBackButton: true
  };
}
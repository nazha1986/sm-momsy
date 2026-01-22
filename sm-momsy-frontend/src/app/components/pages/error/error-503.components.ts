import { Component } from '@angular/core';
import { ErrorPageComponent, ErrorConfig } from '../../shared/error-page/error-page.component';

@Component({
  selector: 'app-maintenance',
  standalone: true,
  imports: [ErrorPageComponent],
  template: `<app-error-page [config]="errorConfig"></app-error-page>`
})
export class Error503Component {
  errorConfig: ErrorConfig = {
    code: '503',
    title: 'Under Maintenance',
    message: 'We\'re performing scheduled maintenance to improve your experience. We\'ll be back shortly!',
    illustration: 'serverError',
    showHomeButton: false,
    showBackButton: false,
    customActionLabel: 'Check Status',
    customActionRoute: '/status'
  };
}
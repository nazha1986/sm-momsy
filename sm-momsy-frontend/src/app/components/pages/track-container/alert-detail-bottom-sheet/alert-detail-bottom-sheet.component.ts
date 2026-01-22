// src/app/components/shared/modal/alert-detail-bottom-sheet.component.ts
import { Component, Input, Output, EventEmitter, ViewChild, ViewEncapsulation } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FeatherModule } from 'angular-feather';
import { TrackingAlert, Tracking, AlertSeverity, formatRelativeTime } from '../../../../models/tracking.model';
import { BottomSheetComponent } from '../../../shared/modal/bottom-sheet.component';
import { BadgeComponent } from '../../../shared';
import { ModalButton } from '../../../../services/modal.service';

@Component({
  selector: 'app-alert-detail-bottom-sheet',
  standalone: true,
  imports: [CommonModule, FeatherModule, BottomSheetComponent],
  templateUrl: './alert-detail-bottom-sheet.component.html',
  styleUrls: ['./alert-detail-bottom-sheet.component.scss'],
})
export class AlertDetailBottomSheetComponent {
  @ViewChild('sheet') sheet!: BottomSheetComponent;
  
  @Input() alert: TrackingAlert | null = null;
  @Input() tracking: Tracking | null = null;
  @Input() carrierLogoPath: string = '/assets/images/carriers/';
  
  @Output() viewTracking = new EventEmitter<Tracking>();
  @Output() resolveAlert = new EventEmitter<TrackingAlert>();
  @Output() closed = new EventEmitter<any>();
  @Output() dismissed = new EventEmitter<any>();

  open() {
    this.sheet.open();
  }

  close(result?: any) {
    this.sheet.close(result);
  }

  dismiss(reason?: any) {
    this.sheet.dismiss(reason);
  }

  onClose(result: any) {
    this.closed.emit(result);
  }

  onDismiss(reason: any) {
    this.dismissed.emit(reason);
  }

  getButtons() {
    const buttons: ModalButton[] = [];

    // View Tracking Button
    if (this.tracking) {
      buttons.push({
        text: 'View',
        isOutline: true,
        type: 'primary',
        icon: 'navigation',
        size: 'sm',
        onClick: () => {
          this.viewTracking.emit(this.tracking!);
          this.close('view-tracking');
        }
      });
    }

    // Resolve Button
    if (this.alert && !this.alert.resolved) {
      buttons.push({
        text: 'Mark as Resolved',
        type: 'success',
        isOutline: true,
        icon: 'check',
        onClick: () => {
          this.resolveAlert.emit(this.alert!);
          this.close('resolved');
        }
      });
    }

    return buttons;
  }

// src/app/components/pages/track-container/alert-detail-bottom-sheet/alert-detail-bottom-sheet.component.ts
getSeverityClass(): string {
  if (!this.alert || !this.alert.severity) return 'info';
  
  const map: Record<string, string> = {
    'INFO': 'info',
    'WARNING': 'warning',
    'ERROR': 'danger',
    'CRITICAL': 'danger'
  };
  
  return map[this.alert.severity] || 'info';
}

getCarrierLogo(): string {
  if (!this.tracking || !this.tracking.carrier) 
    return `${this.carrierLogoPath}default-carrier.png`;
  
  // ✅ Usa logoUrl dal backend
  return this.tracking.carrier.logoUrl || `${this.carrierLogoPath}default-carrier.png`;
}

  getSeverityIcon(): string {
    if (!this.alert) return 'info';
    return this.alert.severity === 'WARNING' ? 'alert-triangle' : 'alert-circle';
  }

  formatRelativeTime = formatRelativeTime;
}
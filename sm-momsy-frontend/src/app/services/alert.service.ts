// src/app/services/alert.service.ts
import { Injectable, ComponentRef, ViewContainerRef } from '@angular/core';
import { AlertComponent, AlertType, AlertVariant } from '../components/shared/alert/alert.component';

export interface AlertConfig {
    type?: AlertType;
    variant?: AlertVariant;
    title?: string;
    message: string;
    dismissible?: boolean;
    showIcon?: boolean;
    customIcon?: string;
    autoClose?: number;
    size?: 'mini' | 'normal';
    customClass?: string;
}

@Injectable({
    providedIn: 'root'
})
export class AlertService {
    private alertContainer?: ViewContainerRef;
    private alerts: ComponentRef<AlertComponent>[] = [];

    setContainer(container: ViewContainerRef) {
        this.alertContainer = container;
    }

    show(config: AlertConfig): ComponentRef<AlertComponent> | null {
        if (!this.alertContainer) {
            console.warn('AlertService: Container non inizializzato. Usa setContainer() prima.');
            return null;
        }
        const componentRef = this.alertContainer.createComponent(AlertComponent);

        componentRef.instance.type = config.type || 'primary';
        componentRef.instance.variant = config.variant || 'light';
        componentRef.instance.title = config.title;
        componentRef.instance.message = config.message;
        componentRef.instance.dismissible = config.dismissible ?? true;
        componentRef.instance.showIcon = config.showIcon ?? true;
        componentRef.instance.customIcon = config.customIcon;
        componentRef.instance.autoClose = config.autoClose;
        componentRef.instance.size = config.size || 'normal';
        componentRef.instance.customClass = config.customClass;
        componentRef.instance.isVisible = true;

        componentRef.instance.onClose.subscribe(() => {
            this.removeAlert(componentRef);
        });

        this.alerts.push(componentRef);
        return componentRef;
    }

    private removeAlert(componentRef: ComponentRef<AlertComponent>) {
        const index = this.alerts.indexOf(componentRef);
        if (index > -1) {
            this.alerts.splice(index, 1);
        }
        const viewIndex = this.alertContainer?.indexOf(componentRef.hostView);
        if (viewIndex !== undefined && viewIndex >= 0) {
            this.alertContainer?.remove(viewIndex);
        }
        componentRef.destroy();
    }

    clearAll() {
        this.alerts.forEach(alert => {
            alert.instance.dismiss();
        });
    }

    // ====================================================================
    // METODI DI CONVENIENCE PER OGNI VARIANTE
    // ====================================================================

    // --- VARIANTE 'SOLID' (Sfondo pieno) ---
    success(message: string, title?: string, autoClose: number = 5000): ComponentRef<AlertComponent> | null {
        return this.show({ type: 'success', title: title || 'Successo', message, autoClose, dismissible: true, variant: 'solid' });
    }
    error(message: string, title?: string): ComponentRef<AlertComponent> | null {
        return this.show({ type: 'danger', title: title || 'Errore', message, dismissible: true, variant: 'solid' });
    }
    warning(message: string, title?: string, autoClose: number = 7000): ComponentRef<AlertComponent> | null {
        return this.show({ type: 'warning', title: title || 'Attenzione', message, autoClose, dismissible: true, variant: 'solid' });
    }
    info(message: string, title?: string, autoClose: number = 7000): ComponentRef<AlertComponent> | null {
        return this.show({ type: 'info', title: title || 'Informazione', message, autoClose, dismissible: true, variant: 'solid' });
    }
    
    // --- VARIANTE 'LIGHT' (Sfondo chiaro) ---
    successLight(message: string, title?: string, autoClose: number = 5000): ComponentRef<AlertComponent> | null {
        return this.show({ type: 'success', title: title || 'Successo', message, autoClose, dismissible: true, variant: 'light' });
    }
    errorLight(message: string, title?: string, autoClose: number = 7000): ComponentRef<AlertComponent> | null {
        return this.show({ type: 'danger', title: title || 'Errore', message, autoClose, dismissible: true, variant: 'light' });
    }
    warningLight(message: string, title?: string, autoClose: number = 7000): ComponentRef<AlertComponent> | null {
        return this.show({ type: 'warning', title: title || 'Attenzione', message, autoClose, dismissible: true, variant: 'light' });
    }
    infoLight(message: string, title?: string, autoClose: number = 7000): ComponentRef<AlertComponent> | null {
        return this.show({ type: 'info', title: title || 'Informazione', message, autoClose, dismissible: true, variant: 'light' });
    }

    // --- VARIANTE 'OUTLINE' (Bordo colorato, sfondo trasparente) ---
    successOutline(message: string, title?: string, autoClose: number = 5000): ComponentRef<AlertComponent> | null {
        return this.show({ type: 'success', title: title || 'Successo', message, autoClose, dismissible: true, variant: 'outline' });
    }
    errorOutline(message: string, title?: string, autoClose: number = 7000): ComponentRef<AlertComponent> | null {
        return this.show({ type: 'danger', title: title || 'Errore', message, autoClose, dismissible: true, variant: 'outline' });
    }
    warningOutline(message: string, title?: string, autoClose: number = 7000): ComponentRef<AlertComponent> | null {
        return this.show({ type: 'warning', title: title || 'Attenzione', message, autoClose, dismissible: true, variant: 'outline' });
    }
    infoOutline(message: string, title?: string, autoClose: number = 7000): ComponentRef<AlertComponent> | null {
        return this.show({ type: 'info', title: title || 'Informazione', message, autoClose, dismissible: true, variant: 'outline' });
    }

    // --- VARIANTE 'BORDER-LEFT' (Bordo a sinistra) ---
    successBordered(message: string, title?: string, autoClose: number = 5000): ComponentRef<AlertComponent> | null {
        return this.show({ type: 'success', title: title || 'Successo', message, autoClose, dismissible: true, variant: 'border-left' });
    }
    errorBordered(message: string, title?: string, autoClose: number = 7000): ComponentRef<AlertComponent> | null {
        return this.show({ type: 'danger', title: title || 'Errore', message, autoClose, dismissible: true, variant: 'border-left' });
    }
    warningBordered(message: string, title?: string, autoClose: number = 7000): ComponentRef<AlertComponent> | null {
        return this.show({ type: 'warning', title: title || 'Attenzione', message, autoClose, dismissible: true, variant: 'border-left' });
    }
    infoBordered(message: string, title?: string, autoClose: number = 7000): ComponentRef<AlertComponent> | null {
        return this.show({ type: 'info', title: title || 'Informazione', message, autoClose, dismissible: true, variant: 'border-left' });
    }

    // --- VARIANTE 'SHADOW' (Con ombra) ---
    successShadow(message: string, title?: string, autoClose: number = 5000): ComponentRef<AlertComponent> | null {
        return this.show({ type: 'success', title: title || 'Successo', message, autoClose, dismissible: true, variant: 'shadow' });
    }
    errorShadow(message: string, title?: string, autoClose: number = 7000): ComponentRef<AlertComponent> | null {
        return this.show({ type: 'danger', title: title || 'Errore', message, autoClose, dismissible: true, variant: 'shadow' });
    }
    warningShadow(message: string, title?: string, autoClose: number = 7000): ComponentRef<AlertComponent> | null {
        return this.show({ type: 'warning', title: title || 'Attenzione', message, autoClose, dismissible: true, variant: 'shadow' });
    }
    infoShadow(message: string, title?: string, autoClose: number = 7000): ComponentRef<AlertComponent> | null {
        return this.show({ type: 'info', title: title || 'Informazione', message, autoClose, dismissible: true, variant: 'shadow' });
    }
}
// src/app/components/ui-elements/ui-elements.component.ts
import { Component, ViewChild, ViewContainerRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FeatherModule } from 'angular-feather';
import { GenericExampleComponent } from '../examples/app-generic-examples.component';
import { FlatpickrExampleComponent } from '../examples/flatpickr-example.component';
import { ProgressExampleComponent } from '../examples/progress-example.component';
import { DropDownExampleComponent } from '../examples/dropdown-example.component';
import { ModalExampleComponent } from '../examples/modal-example.component';
import { PaginationExampleComponent } from '../examples/pagination-example.component';
import { AlertService } from '../../services/alert.service';
import { ModalService } from '../../services/modal.service';
import { ToastComponent } from '../shared';

@Component({
  selector: 'app-ui-elements',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    FeatherModule,
    GenericExampleComponent,
    FlatpickrExampleComponent,
    ProgressExampleComponent,
    DropDownExampleComponent,
    ModalExampleComponent,
    PaginationExampleComponent,
    ToastComponent
  ],
  templateUrl: './ui-elements.component.html',
  styleUrl: './ui-elements.component.scss'
})
export class UiElementsComponent {
  activeSection = 'generic';
  showCode = false;
  // --- ViewChild per AlertContainer ---
  @ViewChild('alertContainer', { read: ViewContainerRef }) alertContainer!: ViewContainerRef;
  @ViewChild('modalContainer', { read: ViewContainerRef }) modalContainer!: ViewContainerRef;
  constructor(private alertService: AlertService, private modalService: ModalService){}

  ngAfterViewInit(): void {
    this.alertService.setContainer(this.alertContainer);
        // Imposta il container DOPO che la view è stata inizializzata
    if (this.modalContainer) {
      this.modalService.setViewContainer(this.modalContainer);
    }
  }
  sections = [
    {
      id: 'generic',
      title: 'Componenti Base',
      icon: 'grid',
      count: 12
    },
    {
      id: 'datepicker',
      title: 'Date Picker',
      icon: 'calendar',
      count: 8
    },
    {
      id: 'dropdown',
      title: 'Dropdown Elements',
      icon: 'edit-3',
      count: 8
    },
    {
      id: 'modal',
      title: 'Modals',
      icon: 'navigation',
      count: 14
    },
    {
      id: 'pagination',
      title: 'Pagination',
      icon: 'message-circle',
      count: 12
    },
    {
      id: 'progress',
      title: 'Progress',
      icon: 'message-circle',
      count: 12
    }
  ];

  setActiveSection(sectionId: string) {
    this.activeSection = sectionId;
    
    // Scroll to section (smooth)
    const element = document.getElementById(`section-${sectionId}`);
    if (element) {
      element.scrollIntoView({ 
        behavior: 'smooth', 
        block: 'start' 
      });
    }
  }

  toggleCodeView() {
    this.showCode = !this.showCode;
    // Logic per mostrare/nascondere esempi di codice sarà implementata
    console.log('Toggle code view:', this.showCode);
  }

  exportComponents() {
    // Logic per esportare la documentazione
    console.log('Export documentation');
    // Qui potresti implementare un export PDF o altro formato
  }


}
// esempio-progress.component.ts

import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProgressComponent } from '../shared/progress/progress.component';
import { ProgressCircularComponent } from '../shared/progress/progress-circular.component';
import { ProgressStepsComponent } from '../shared/progress/progress-steps.component';
import { ProgressInfiniteComponent } from '../shared/progress/progress-infinite.component';

@Component({
  selector: 'app-progress-example',
  standalone: true,
  imports: [
    CommonModule,
    ProgressComponent,
    ProgressCircularComponent,
    ProgressStepsComponent,
    ProgressInfiniteComponent
  ],
  template: `
    <div class="container">
      <h2>Progress Bar Esempi</h2>
      
      <!-- Progress Bar Base -->
      <div class="mb-4">
        <h3>Progress Bar Base</h3>
        <app-progress [value]="75"></app-progress>
      </div>

      <!-- Progress Bar con Label -->
      <div class="mb-4">
        <h3>Progress Bar con Label</h3>
        <app-progress 
          [value]="uploadProgress" 
          [showLabel]="true"
          label="Upload in corso"
          [showValue]="true"
          variant="success">
        </app-progress>
      </div>

      <!-- Progress Bar Striped e Animated -->
      <div class="mb-4">
        <h3>Progress Bar Striped e Animated</h3>
        <app-progress 
          [value]="60" 
          [striped]="true"
          [animated]="true"
          variant="primary">
        </app-progress>
      </div>

      <!-- Progress Bar Dimensioni -->
      <div class="mb-4">
        <h3>Progress Bar Dimensioni</h3>
        <app-progress [value]="45" size="sm" variant="warning" class="mb-2"></app-progress>
        <app-progress [value]="45" variant="warning" class="mb-2"></app-progress>
        <app-progress [value]="45" size="lg" variant="warning" class="mb-2"></app-progress>
      </div>

      <!-- Progress Circolari -->
      <div class="mb-4">
        <h3>Progress Circolari</h3>
        <div class="row">
          <div class="col-md-4">
            <app-progress-circular 
              [value]="cpuUsage" 
              variant="primary"
              label="CPU">
            </app-progress-circular>
          </div>
          <div class="col-md-4">
            <app-progress-circular 
              [value]="memoryUsage" 
              variant="success"
              label="Memory"
              size="lg">
            </app-progress-circular>
          </div>
          <div class="col-md-4">
            <app-progress-circular 
              [value]="diskUsage" 
              variant="danger"
              label="Disk">
            </app-progress-circular>
          </div>
        </div>
      </div>

      <!-- Progress Steps -->
      <div class="mb-4">
        <h3>Progress Steps</h3>
        <app-progress-steps 
          [totalSteps]="5" 
          [currentStep]="currentStep"
          variant="primary">
        </app-progress-steps>
        
        <div class="mt-3">
          <button class="btn btn--primary btn--sm" (click)="previousStep()">Previous</button>
          <button class="btn btn--primary btn--sm ml-2" (click)="nextStep()">Next</button>
        </div>
      </div>

      <!-- Progress Infinito -->
      <div class="mb-4">
        <h3>Progress Infinito</h3>
        <app-progress-infinite variant="primary"></app-progress-infinite>
      </div>
    </div>
  `
})
export class ProgressExampleComponent {
  uploadProgress = 65;
  cpuUsage = 45;
  memoryUsage = 78;
  diskUsage = 90;
  currentStep = 2;

  nextStep(): void {
    if (this.currentStep < 5) {
      this.currentStep++;
    }
  }

  previousStep(): void {
    if (this.currentStep > 1) {
      this.currentStep--;
    }
  }
}
// src/app/components/examples/dropdown-example.component.ts
import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { DropdownComponent } from '../shared/dropdown/dropdown.component';
import { DropdownDividerComponent, DropdownItemComponent } from '../shared/dropdown/dropdown-item.component';
import { SelectDropdownComponent, SelectOption } from '../shared/select-dropdown/select-dropdown.component';
import { RippleDirective } from '../shared/directives/ripple.directive';

@Component({
  selector: 'app-dropdown-example',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    DropdownComponent,
    DropdownItemComponent,
    DropdownDividerComponent,
    SelectDropdownComponent,
    RippleDirective
  ],
  template: `
    <div class="p-4">
      <h3 class="mb-4">Dropdown Examples</h3>
      
      <!-- Basic Dropdown -->
      <div class="mb-4">
        <h5>Basic Dropdown</h5>
        <app-dropdown [label]="'Actions'" [buttonClass]="'btn btn--primary'">
          <app-dropdown-item icon="edit" (itemClick)="onEdit()">Edit</app-dropdown-item>
          <app-dropdown-item icon="copy" (itemClick)="onCopy()">Copy</app-dropdown-item>
          <app-dropdown-divider></app-dropdown-divider>
          <app-dropdown-item icon="trash-2" (itemClick)="onDelete()">Delete</app-dropdown-item>
        </app-dropdown>
      </div>
      
      <!-- Select Dropdown -->
      <div class="mb-4">
        <h5>Select Dropdown</h5>
        <app-select-dropdown 
          [options]="countries" 
          [(ngModel)]="selectedCountry"
          [searchable]="true" 
          placeholder="Select a country">
        </app-select-dropdown>
        <p class="mt-2" *ngIf="selectedCountry">
          Selected: {{ getSelectedCountryLabel() }}
        </p>
      </div>

      <!-- Multiple Select Dropdown -->
      <div class="mb-4">
        <h5>Multiple Select Dropdown</h5>
        <app-select-dropdown 
          [options]="countries" 
          [(ngModel)]="selectedCountries"
          [multiple]="true"
          [searchable]="true" 
          placeholder="Select multiple countries">
        </app-select-dropdown>
        <p class="mt-2" *ngIf="selectedCountries.length > 0">
          Selected: {{ getSelectedCountriesLabels() }}
        </p>
      </div>
      
      <!-- Button with Ripple -->
      <div class="mb-4">
        <h5>Button with Ripple Effect</h5>
        <button class="btn btn--primary" appRipple>
          Click me
        </button>
        <button class="btn btn--secondary ms-2" appRipple [rippleColor]="'rgba(0, 0, 0, 0.3)'">
          Different ripple
        </button>
      </div>

      <!-- Dropdown with different positions -->
      <div class="mb-4">
        <h5>Dropdown Positions</h5>
        <div class="d-flex gap-2">
          <app-dropdown [label]="'Left'" [position]="'left'" [buttonClass]="'btn btn--info'">
            <app-dropdown-item>Action 1</app-dropdown-item>
            <app-dropdown-item>Action 2</app-dropdown-item>
          </app-dropdown>
          
          <app-dropdown [label]="'Right'" [position]="'right'" [buttonClass]="'btn btn--warning'">
            <app-dropdown-item>Action 1</app-dropdown-item>
            <app-dropdown-item>Action 2</app-dropdown-item>
          </app-dropdown>
          
          <app-dropdown [label]="'Center'" [position]="'center'" [buttonClass]="'btn btn--success'">
            <app-dropdown-item>Action 1</app-dropdown-item>
            <app-dropdown-item>Action 2</app-dropdown-item>
          </app-dropdown>
        </div>
      </div>

      <!-- Clearable Select -->
      <div class="mb-4">
        <h5>Clearable Select</h5>
        <app-select-dropdown 
          [options]="simpleOptions" 
          [(ngModel)]="selectedSimple"
          [clearable]="true"
          placeholder="Select with clear option">
        </app-select-dropdown>
      </div>
    </div>
  `
})
export class DropDownExampleComponent {
  selectedCountry: string = '';
  selectedCountries: string[] = [];
  selectedSimple: string = '';

  countries: SelectOption[] = [
    { label: 'Italy', value: 'it', group: 'Europe' },
    { label: 'France', value: 'fr', group: 'Europe' },
    { label: 'Germany', value: 'de', group: 'Europe' },
    { label: 'Spain', value: 'es', group: 'Europe' },
    { label: 'USA', value: 'us', group: 'North America' },
    { label: 'Canada', value: 'ca', group: 'North America' },
    { label: 'Mexico', value: 'mx', group: 'North America' },
    { label: 'Japan', value: 'jp', group: 'Asia' },
    { label: 'China', value: 'cn', group: 'Asia' },
    { label: 'South Korea', value: 'kr', group: 'Asia' }
  ];

  simpleOptions: SelectOption[] = [
    { label: 'Option 1', value: 'opt1' },
    { label: 'Option 2', value: 'opt2' },
    { label: 'Option 3', value: 'opt3' },
    { label: 'Option 4', value: 'opt4' }
  ];

  onEdit(): void {
    console.log('Edit clicked');
    alert('Edit action triggered!');
  }

  onCopy(): void {
    console.log('Copy clicked');
    alert('Copy action triggered!');
  }

  onDelete(): void {
    console.log('Delete clicked');
    if (confirm('Are you sure you want to delete?')) {
      alert('Delete action triggered!');
    }
  }

  getSelectedCountryLabel(): string {
    const country = this.countries.find(c => c.value === this.selectedCountry);
    return country ? country.label : '';
  }

  getSelectedCountriesLabels(): string {
    return this.selectedCountries
      .map(value => {
        const country = this.countries.find(c => c.value === value);
        return country ? country.label : value;
      })
      .join(', ');
  }
}
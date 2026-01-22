// src/app/components/shared/select-dropdown/select-dropdown.component.ts
import { Component, Input, Output, EventEmitter, forwardRef, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { ClickOutsideDirective } from '../directives/click-outside.directive';
import { FeatherModule } from 'angular-feather';

export interface SelectOption {
  id?: string,
  label: string;
  value: any;
  disabled?: boolean;
  group?: string;
}

@Component({
  selector: 'app-select-dropdown',
  standalone: true,
  imports: [CommonModule, FormsModule, ClickOutsideDirective, FeatherModule],
  template: `
    <div class="dropdown-select" 
         [class.dropdown-select--multiple]="multiple" 
         [class.dropdown-select--sm]="size === 'sm'" 
         [class.dropdown-select--lg]="size === 'lg'" 
         [class.active]="isOpen" 
         (clickOutside)="close()">
      
      <div class="dropdown-select__toggle dropdown-select__toggle--no-caret" 
           [class.disabled]="disabled" 
           (click)="toggle($event)">
        
        <!-- Single selection display -->
        <span *ngIf="!multiple && !selectedValue" 
              class="dropdown-select__toggle-placeholder">
          {{ placeholder }}
        </span>
        
        <span *ngIf="!multiple && selectedValue">
          {{ getSelectedLabel() }}
        </span>
        
        <!-- Multiple selection display -->
        <div *ngIf="multiple && selectedValues.length > 0" class="selected-items">
          <div *ngFor="let value of selectedValues; trackBy: trackByValue" class="selected-item">
            {{ getOptionLabel(value) }}
            <span class="remove-btn" (click)="removeSelection(value, $event)">&times;</span>
          </div>
        </div>
        
        <span *ngIf="multiple && selectedValues.length === 0" 
              class="dropdown-select__toggle-placeholder">
          {{ placeholder }}
        </span>
        
        <!-- Icons -->
        <i-feather name="chevron-down" 
                   class="toggle-icon"
                   [style.transform]="isOpen ? 'rotate(180deg)' : ''">
        </i-feather>
        
        <button *ngIf="clearable && hasSelection()" 
                type="button" 
                class="clear-btn" 
                (click)="clearSelection($event)">
          <i-feather name="x"></i-feather>
        </button>
      </div>
      
      <div class="dropdown-select__menu" [class.show]="isOpen">
        <!-- Search input -->
        <div *ngIf="searchable" class="dropdown-select__search">
          <input type="text" 
                 [(ngModel)]="searchTerm" 
                 [placeholder]="searchPlaceholder" 
                 (input)="onSearchChange()"
                 (click)="$event.stopPropagation()">
        </div>
        
        <!-- Options without groups -->
        <ng-container *ngIf="!hasGroups">
          <div *ngFor="let option of filteredOptions; trackBy: trackByOption" 
               class="dropdown-select__item" 
               [class.selected]="isSelected(option)" 
               [class.disabled]="option.disabled" 
               (click)="selectOption(option, $event)">
            {{ option.label }}
          </div>
        </ng-container>
        
        <!-- Options with groups -->
        <ng-container *ngIf="hasGroups">
          <ng-container *ngFor="let group of groupedOptions | keyvalue; trackBy: trackByGroup">
            <div *ngIf="group.key" class="dropdown-select__optgroup">{{ group.key }}</div>
            <div class="dropdown-select__optgroup-items">
              <div *ngFor="let option of group.value; trackBy: trackByOption" 
                   class="dropdown-select__item" 
                   [class.selected]="isSelected(option)" 
                   [class.disabled]="option.disabled" 
                   (click)="selectOption(option, $event)">
                {{ option.label }}
              </div>
            </div>
          </ng-container>
        </ng-container>
        
        <!-- Empty state -->
        <div *ngIf="filteredOptions.length === 0" class="dropdown-select__empty">
          Nessuna opzione trovata
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./select-dropdown.component.scss'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SelectDropdownComponent),
      multi: true
    }
  ]
})
export class SelectDropdownComponent implements ControlValueAccessor {
  @Input() options: SelectOption[] = [];
  @Input() placeholder: string = 'Seleziona un\'opzione';
  @Input() searchable: boolean = false;
  @Input() searchPlaceholder: string = 'Cerca...';
  @Input() multiple: boolean = false;
  @Input() disabled: boolean = false;
  @Input() size: 'sm' | 'default' | 'lg' = 'default';
  @Input() clearable: boolean = false;

  @Output() selectionChange = new EventEmitter<any>();

  isOpen: boolean = false;
  searchTerm: string = '';
  selectedValue: any = null;
  selectedValues: any[] = [];

  private onChange: (value: any) => void = () => {};
  private onTouched: () => void = () => {};

  constructor(private cdr: ChangeDetectorRef) {}

  get displayText(): string {
    if (this.multiple) {
      if (this.selectedValues.length === 0) {
        return this.placeholder;
      }
      return `${this.selectedValues.length} selezionati`;
    } else {
      if (this.selectedValue === null || this.selectedValue === undefined) {
        return this.placeholder;
      }
      const option = this.options.find(opt => opt.value === this.selectedValue);
      return option ? option.label : this.placeholder;
    }
  }

  get filteredOptions(): SelectOption[] {
    if (!this.searchable || !this.searchTerm) {
      return this.options;
    }
    const term = this.searchTerm.toLowerCase();
    return this.options.filter(opt => 
      opt.label.toLowerCase().includes(term)
    );
  }

  get groupedOptions(): Map<string, SelectOption[]> {
    const grouped = new Map<string, SelectOption[]>();
    this.filteredOptions.forEach(option => {
      const group = option.group || '';
      if (!grouped.has(group)) {
        grouped.set(group, []);
      }
      grouped.get(group)!.push(option);
    });
    return grouped;
  }

  get hasGroups(): boolean {
    return this.options.some(opt => opt.group);
  }

  toggle(event?: Event): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    
    if (this.disabled) return;
    
    this.isOpen = !this.isOpen;
    if (!this.isOpen) {
      this.searchTerm = '';
    }
    this.cdr.detectChanges();
  }

  close(): void {
    this.isOpen = false;
    this.searchTerm = '';
    this.cdr.detectChanges();
  }

  selectOption(option: SelectOption, event: Event): void {
    event.stopPropagation();
    if (option.disabled) return;

    if (this.multiple) {
      const index = this.selectedValues.indexOf(option.value);
      if (index > -1) {
        this.selectedValues.splice(index, 1);
      } else {
        this.selectedValues.push(option.value);
      }
      this.onChange([...this.selectedValues]);
      this.selectionChange.emit([...this.selectedValues]);
    } else {
      this.selectedValue = option.value;
      this.onChange(this.selectedValue);
      this.selectionChange.emit(this.selectedValue);
      this.close();
    }
    
    this.onTouched();
    this.cdr.detectChanges();
  }

  isSelected(option: SelectOption): boolean {
    if (this.multiple) {
      return this.selectedValues.includes(option.value);
    } else {
      return this.selectedValue === option.value;
    }
  }

  removeSelection(value: any, event: Event): void {
    event.stopPropagation();
    const index = this.selectedValues.indexOf(value);
    if (index > -1) {
      this.selectedValues.splice(index, 1);
      this.onChange([...this.selectedValues]);
      this.selectionChange.emit([...this.selectedValues]);
      this.cdr.detectChanges();
    }
  }

  clearSelection(event: Event): void {
    event.stopPropagation();
    if (this.multiple) {
      this.selectedValues = [];
      this.onChange([]);
      this.selectionChange.emit([]);
    } else {
      this.selectedValue = null;
      this.onChange(null);
      this.selectionChange.emit(null);
    }
    this.cdr.detectChanges();
  }

  hasSelection(): boolean {
    return this.multiple ? this.selectedValues.length > 0 : this.selectedValue !== null && this.selectedValue !== undefined;
  }

  getSelectedLabel(): string {
    const option = this.options.find(opt => opt.value === this.selectedValue);
    return option?.label || '';
  }

  getOptionLabel(value: any): string {
    const option = this.options.find(opt => opt.value === value);
    return option?.label || '';
  }

  onSearchChange(): void {
    // Trigger change detection when search term changes
    this.cdr.detectChanges();
  }

  // TrackBy functions for performance
  trackByValue(index: number, value: any): any {
    return value;
  }

  trackByOption(index: number, option: SelectOption): any {
    return option.value;
  }

  trackByGroup(index: number, group: any): string {
    return group.key;
  }

  // ControlValueAccessor implementation
  writeValue(value: any): void {
    if (this.multiple) {
      this.selectedValues = Array.isArray(value) ? [...value] : [];
    } else {
      this.selectedValue = value;
    }
    this.cdr.detectChanges();
  }

  registerOnChange(fn: any): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: any): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.disabled = isDisabled;
    this.cdr.detectChanges();
  }
}
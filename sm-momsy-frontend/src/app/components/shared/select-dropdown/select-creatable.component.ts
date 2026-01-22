// src/app/components/shared/select-creatable/select-creatable.component.ts

import { 
  Component, 
  Input, 
  Output, 
  EventEmitter, 
  forwardRef, 
  ChangeDetectorRef,
  OnInit
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { ClickOutsideDirective } from '../directives/click-outside.directive';
import { FeatherModule } from 'angular-feather';

export interface SelectCreatableOption {
  label: string;
  value: any;
  disabled?: boolean;
  group?: string;
  isCustom?: boolean; // ✅ Flag per distinguere opzioni custom
  data?: any;         // ✅ Dati aggiuntivi (es. PortResponse completo)
}

export interface CreateOptionEvent {
  searchTerm: string;
  createdOption: SelectCreatableOption;
}

@Component({
  selector: 'app-select-creatable',
  standalone: true,
  imports: [CommonModule, FormsModule, ClickOutsideDirective, FeatherModule],
  template: `
    <div 
      class="dropdown-select" 
      [class.dropdown-select--multiple]="multiple"
      [class.dropdown-select--sm]="size === 'sm'"
      [class.dropdown-select--lg]="size === 'lg'"
      [class.active]="isOpen"
      (clickOutside)="close()">
      
      <div 
        class="dropdown-select__toggle dropdown-select__toggle--no-caret" 
        [class.disabled]="disabled"
        (click)="toggle($event)">
        
        <!-- Single selection display -->
        <span *ngIf="!multiple && !selectedValue" class="dropdown-select__toggle-placeholder">
          {{ placeholder }}
        </span>
        <span *ngIf="!multiple && selectedValue">
          {{ getSelectedLabel() }}
          <span *ngIf="isCustomOption(selectedValue)" class="custom-badge">
            <i-feather name="map-pin" class="icon-xs"></i-feather>
            Manually Added
          </span>
        </span>

        <!-- Multiple selection display -->
        <div *ngIf="multiple && selectedValues.length > 0" class="selected-items">
          <div *ngFor="let value of selectedValues; trackBy: trackByValue" class="selected-item">
            {{ getOptionLabel(value) }}
            <span *ngIf="isCustomOption(value)" class="custom-badge-sm">
              <i-feather name="map-pin" class="icon-xs"></i-feather>
            </span>
            <span class="remove-btn" (click)="removeSelection(value, $event)">&times;</span>
          </div>
        </div>
        <span *ngIf="multiple && selectedValues.length === 0" class="dropdown-select__toggle-placeholder">
          {{ placeholder }}
        </span>

        <!-- Icons -->
        <i-feather 
          name="chevron-down" 
          class="toggle-icon" 
          [style.transform]="isOpen ? 'rotate(180deg)' : ''">
        </i-feather>
        <button 
          *ngIf="clearable && hasSelection()" 
          type="button" 
          class="clear-btn"
          (click)="clearSelection($event)">
          <i-feather name="x"></i-feather>
        </button>
      </div>

      <div class="dropdown-select__menu" [class.show]="isOpen">
        
        <!-- Search input -->
        <div *ngIf="searchable" class="dropdown-select__search">
          <input 
            type="text"
            [(ngModel)]="searchTerm"
            [placeholder]="searchPlaceholder"
            (input)="onSearchChange()"
            (click)="$event.stopPropagation()"
            #searchInput>
        </div>

        <!-- Options without groups -->
        <ng-container *ngIf="!hasGroups && filteredOptions.length > 0">
          <div 
            *ngFor="let option of filteredOptions; trackBy: trackByOption"
            class="dropdown-select__item"
            [class.selected]="isSelected(option)"
            [class.disabled]="option.disabled"
            [class.dropdown-select__item--custom]="option.isCustom"
            (click)="selectOption(option, $event)">
            {{ option.label }}
            <span *ngIf="option.isCustom" class="custom-badge-inline">
              <i-feather name="map-pin" class="icon-xs"></i-feather>
              Manually Added
            </span>
          </div>
        </ng-container>

        <!-- Options with groups -->
        <ng-container *ngIf="hasGroups && filteredOptions.length > 0">
          <ng-container *ngFor="let group of groupedOptions | keyvalue; trackBy: trackByGroup">
            <div *ngIf="group.key" class="dropdown-select__optgroup">{{ group.key }}</div>
            <div class="dropdown-select__optgroup-items">
              <div 
                *ngFor="let option of group.value; trackBy: trackByOption"
                class="dropdown-select__item"
                [class.selected]="isSelected(option)"
                [class.disabled]="option.disabled"
                [class.dropdown-select__item--custom]="option.isCustom"
                (click)="selectOption(option, $event)">
                {{ option.label }}
                <span *ngIf="option.isCustom" class="custom-badge-inline">
                  <i-feather name="map-pin" class="icon-xs"></i-feather>
                  Manually Added
                </span>
              </div>
            </div>
          </ng-container>
        </ng-container>

        <div 
          *ngIf="canCreate && searchTerm && filteredOptions.length === 0" 
          class="dropdown-select__create"
          (click)="createOption($event)">
          <i-feather name="plus-circle" class="icon-sm mr-2"></i-feather>
          <span>Create: <strong>{{ searchTerm }}</strong></span>
        </div>

        <!-- Empty state -->
        <div 
          *ngIf="!canCreate && filteredOptions.length === 0 && searchTerm" 
          class="dropdown-select__empty">
          {{ emptyMessage }}
        </div>
        
        <div 
          *ngIf="filteredOptions.length === 0 && !searchTerm" 
          class="dropdown-select__empty">
          {{ emptyMessage }}
        </div>
      </div>
    </div>
  `,
  styleUrls: ['./select-dropdown.component.scss'],
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => SelectCreatableComponent),
      multi: true
    }
  ]
})
export class SelectCreatableComponent implements ControlValueAccessor, OnInit {
  @Input() options: SelectCreatableOption[] = [];
  @Input() placeholder: string = 'Select an option';
  @Input() searchable: boolean = false;
  @Input() searchPlaceholder: string = 'Search...';
  @Input() multiple: boolean = false;
  @Input() disabled: boolean = false;
  @Input() size: 'sm' | 'default' | 'lg' = 'default';
  @Input() clearable: boolean = false;
  @Input() canCreate: boolean = true; // ✅ Enable/disable creation
  @Input() emptyMessage: string = 'No options found';
  @Input() createLabel: string = 'Create'; // ✅ Customizable create label

  @Output() selectionChange = new EventEmitter<any>();
  @Output() optionCreated = new EventEmitter<CreateOptionEvent>(); // ✅ Event when custom option is created

  isOpen: boolean = false;
  searchTerm: string = '';
  selectedValue: any = null;
  selectedValues: any[] = [];

  private onChange: (value: any) => void = () => {};
  private onTouched: () => void = () => {};
  
  constructor(private cdr: ChangeDetectorRef) {}

  ngOnInit() {
    // Initialize
  }

  get displayText(): string {
    if (this.multiple) {
      if (this.selectedValues.length === 0) {
        return this.placeholder;
      }
      return `${this.selectedValues.length} selected`;
    } else {
      if (this.selectedValue === null || this.selectedValue === undefined) {
        return this.placeholder;
      }
      const option = this.findOption(this.selectedValue);
      return option ? option.label : this.placeholder;
    }
  }

  get allOptions(): SelectCreatableOption[] {
    // ✅ Merge original options with custom created options
    return [...this.options];
  }

  get filteredOptions(): SelectCreatableOption[] {
    if (!this.searchable || !this.searchTerm) {
      return this.allOptions;
    }

    const term = this.searchTerm.toLowerCase();
    return this.allOptions.filter(opt => 
      opt.label.toLowerCase().includes(term)
    );
  }

  get groupedOptions(): Map<string, SelectCreatableOption[]> {
    const grouped = new Map<string, SelectCreatableOption[]>();
    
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
    return this.allOptions.some(opt => opt.group);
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

  selectOption(option: SelectCreatableOption, event: Event): void {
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

  // ✅ CREATE CUSTOM OPTION
  createOption(event: Event): void {
    event.stopPropagation();

    if (!this.searchTerm.trim()) return;

    // ✅ Create new custom option
    const customOption: SelectCreatableOption = {
      label: this.searchTerm.trim(),
      value: this.generateCustomValue(),
      isCustom: true,
      data: {
        portName: this.searchTerm.trim() // ✅ For port use case
      }
    };

    // ✅ Emit event so parent can handle it
    this.optionCreated.emit({
      searchTerm: this.searchTerm.trim(),
      createdOption: customOption
    });

    // ✅ Select the newly created option
    this.selectOption(customOption, event);

    // ✅ Clear search
    this.searchTerm = '';
    this.cdr.detectChanges();
  }

  private generateCustomValue(): string {
    return `custom_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  isSelected(option: SelectCreatableOption): boolean {
    if (this.multiple) {
      return this.selectedValues.includes(option.value);
    } else {
      return this.selectedValue === option.value;
    }
  }

  isCustomOption(value: any): boolean {
    const option = this.findOption(value);
    return option?.isCustom || false;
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
    return this.multiple 
      ? this.selectedValues.length > 0 
      : this.selectedValue !== null && this.selectedValue !== undefined;
  }

  getSelectedLabel(): string {
    const option = this.findOption(this.selectedValue);
    return option?.label || '';
  }

  getOptionLabel(value: any): string {
    const option = this.findOption(value);
    return option?.label || '';
  }

  private findOption(value: any): SelectCreatableOption | undefined {
    return this.allOptions.find(opt => opt.value === value);
  }

  onSearchChange(): void {
    this.cdr.detectChanges();
  }

  // TrackBy functions
  trackByValue(index: number, value: any): any {
    return value;
  }

  trackByOption(index: number, option: SelectCreatableOption): any {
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
// ================================================================================================
// FILE: src/app/components/shared/tabs/tab-pane.component.ts
// ================================================================================================

import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { trigger, state, style, transition, animate } from '@angular/animations';

@Component({
  selector: 'app-tab-pane',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div 
      class="tabs__pane"
      [class.active]="active"
      [@tabAnimation]="active ? 'active' : 'inactive'"
      [attr.id]="'tab-panel-' + id"
      [attr.aria-labelledby]="id"
      role="tabpanel">
      
      <ng-content *ngIf="active || !lazyLoad"></ng-content>
    </div>
  `,
  animations: [
    trigger('tabAnimation', [
      state('inactive', style({ 
        opacity: 0,
        transform: 'translateX(10px)',
        display: 'none'
      })),
      state('active', style({ 
        opacity: 1,
        transform: 'translateX(0)',
        display: 'block'
      })),
      transition('inactive => active', [
        style({ display: 'block', opacity: 0, transform: 'translateX(10px)' }),
        animate('200ms ease-out')
      ]),
      transition('active => inactive', [
        animate('150ms ease-in', style({ opacity: 0, transform: 'translateX(-10px)' })),
        style({ display: 'none' })
      ])
    ])
  ]
})
export class TabPaneComponent {
  @Input() id!: string;
  @Input() label!: string;
  @Input() icon?: string;
  @Input() active: boolean = false;
  @Input() disabled: boolean = false;
  @Input() lazyLoad: boolean = true;
  @Input() badge?: string;
  @Input() badgeType: string = 'secondary';
}
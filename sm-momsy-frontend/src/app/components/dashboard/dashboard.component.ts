import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FeatherModule } from 'angular-feather';
import { ProgressExampleComponent } from '../examples/progress-example.component';
import { ModalExampleComponent } from '../examples/modal-example.component';
import { PaginationExampleComponent } from '../examples/pagination-example.component';
import { DropDownExampleComponent } from '../examples/dropdown-example.component';
import { GenericExampleComponent } from '../examples/app-generic-examples.component';
import { FlatpickrExampleComponent } from '../examples/flatpickr-example.component';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    FeatherModule,
  ],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit {
  ngOnInit(): void {
  }
}

// src/app/pipes/has-permission.pipe.ts
import { Pipe, PipeTransform } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { SystemResource, ResourceAction } from '../models/user.model';

@Pipe({
  name: 'hasPermission',
  standalone: true,
  pure: false
})
export class HasPermissionPipe implements PipeTransform {
  constructor(private authService: AuthService) {}

  transform(resource: SystemResource, action: ResourceAction): boolean {
    return this.authService.hasPermission(resource, action);
  }
}
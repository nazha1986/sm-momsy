// src/app/pipes/has-role.pipe.ts
import { Pipe, PipeTransform } from '@angular/core';
import { AuthService } from '../services/auth.service';
import { UserRole } from '../models/user.model';

@Pipe({
  name: 'hasRole',
  standalone: true,
  pure: false
})
export class HasRolePipe implements PipeTransform {
  constructor(private authService: AuthService) {}

  transform(roles: UserRole | UserRole[]): boolean {
    const roleArray = Array.isArray(roles) ? roles : [roles];
    return this.authService.hasRoles(roleArray);
  }
}
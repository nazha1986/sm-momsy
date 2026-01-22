import { Component, OnInit, ViewChild, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { Subject, takeUntil } from 'rxjs';
import { FeatherModule } from 'angular-feather';

// Shared Components
import {
  AlertComponent,
  BadgeComponent,
  StatusBadgeComponent,
  SpinnerComponent,
  TagComponent,
  ModalComponent,
  SkeletonComponent
} from '../../shared';
import { TabGroupComponent } from '../../shared/tabs/tab-group.component';
import { TabPaneComponent } from '../../shared/tabs/tab-pane.component';

// Services
import { UsersService } from '../../../services/users.service';
import { ToastService } from '../../../services/toast.service';
import { AuthService } from '../../../services/auth.service';
import { EnumsService } from '../../../services/enums.service';

// Models
import { User, Location, Language, UserRole, UserStatus } from '../../../models/user.model';
import { SelectOption } from '../../shared/select-dropdown/select-dropdown.component';
import { UserUpdateRequest } from '../../../clients/sm';
import { PasswordValidators } from '../../../utils/password-validators';
import { ModalButton } from '../../../services/modal.service';

interface ActivityItem {
  type: 'login' | 'update' | 'password' | 'security';
  title: string;
  description: string;
  timestamp: Date;
  icon: string;
  variant: 'primary' | 'info' | 'warning' | 'success';
}

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    FeatherModule,
    AlertComponent,
    BadgeComponent,
    StatusBadgeComponent,
    SpinnerComponent,
    // TagComponent,
    TabGroupComponent,
    TabPaneComponent,
    ModalComponent
  ],
  templateUrl: './profile.component.html',
  styleUrls: ['./profile.component.scss']
})
export class ProfileComponent implements OnInit, OnDestroy {
  @ViewChild('changePasswordModal') changePasswordModal!: ModalComponent;
  @ViewChild('uploadAvatarModal') uploadAvatarModal!: ModalComponent;

  private destroy$ = new Subject<void>();

  // Current User Data
  currentUser: User | null = null;
  loading = true;
  saving = false;

  // Edit States
  editingPersonalInfo = false;
  editingNotifications = false;
  editingPreferences = false;

  // Forms
  personalInfoForm!: FormGroup;
  notificationForm!: FormGroup;
  preferencesForm!: FormGroup;
  changePasswordForm!: FormGroup;

  // Password visibility
  showCurrentPassword = false;
  showNewPassword = false;
  showConfirmPassword = false;

  // Password strength
  passwordStrength = 0;
  passwordStrengthLabel = '';
  passwordStrengthColor = '';

  // Enums Options
  locationOptions: SelectOption[] = [];
  languageOptions: SelectOption[] = [];

  // Activity Log (mocked)
  recentActivities: ActivityItem[] = [];

  // Avatar Upload
  selectedAvatarFile: File | null = null;
  avatarPreview: string | null = null;
  uploadingAvatar = false;

  constructor(
    private fb: FormBuilder,
    private usersService: UsersService,
    private authService: AuthService,
    private enumsService: EnumsService,
    private toastService: ToastService
  ) {
    this.initializeForms();
  }

  ngOnInit() {
    this.loadEnums();
    this.loadCurrentUser();
    this.setupPasswordStrengthWatcher();
  }

  ngOnDestroy() {
    this.destroy$.next();
    this.destroy$.complete();
  }

  ngAfterViewInit() {
  // Listener per quando la modale avatar si chiude tramite X o backdrop
  this.uploadAvatarModal.closed
    .pipe(takeUntil(this.destroy$))
    .subscribe(() => {
      this.resetAvatarUpload();
    });
  
  this.uploadAvatarModal.dismissed
    .pipe(takeUntil(this.destroy$))
    .subscribe(() => {
      this.resetAvatarUpload();
    });
}

  // ==================== INITIALIZATION ====================

  private initializeForms() {
    // Personal Info Form
    this.personalInfoForm = this.fb.group({
      firstName: ['', [Validators.required, Validators.minLength(2)]],
      lastName: ['', [Validators.required, Validators.minLength(2)]],
      email: ['', [Validators.required, Validators.email]],
      phone: [''],
      whatsappPhone: [''],
      language: ['EN']
    });

    // Notification Form
    this.notificationForm = this.fb.group({
      emailNotifications: [true],
      whatsappNotifications: [false],
      inAppNotifications: [true],
      notificationStartTime: ['08:00'],
      notificationEndTime: ['20:00']
    });

    // Preferences Form
    this.preferencesForm = this.fb.group({
      theme: ['light'],
      uiDensity: ['standard'],
      dateFormat: ['DD/MM/YYYY'],
      timeFormat: ['24h'],
      firstDayOfWeek: ['monday']
    });

    // Change Password Form
    this.changePasswordForm = this.fb.group({
      currentPassword: ['', Validators.required],
      newPassword: ['', [Validators.required, Validators.minLength(8), PasswordValidators.strong]],
      confirmPassword: ['', Validators.required]
    }, { validators: PasswordValidators.matchPassword('newPassword', 'confirmPassword') });
  }

  private loadEnums() {
    // Load Locations
    this.enumsService.locations$
      .pipe(takeUntil(this.destroy$))
      .subscribe(locations => {
        this.locationOptions = locations.map(loc => ({
          id: loc.id || '',
          label: loc.name || loc.code || '',
          value: loc.code || ''
        }));
      });

    // Load Languages
    this.enumsService.languages$
      .pipe(takeUntil(this.destroy$))
      .subscribe(languages => {
        this.languageOptions = languages.map(lang => ({
          label: lang.label || lang.value || '',
          value: lang.value || ''
        }));
      });
  }

loadCurrentUser() {
    this.loading = true;

    // Get current user ID from AuthService
    const userId = this.authService.getCurrentUser()?.id;

    if (!userId) {
      this.toastService.error('Unable to load user data', 'Error');
      this.loading = false;
      return;
    }

    this.usersService.getUserById(userId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (user) => {
          this.currentUser = user;
          this.populateForms(user);
          this.loadMockedActivity();
          this.loading = false;
        },
        error: (error) => {
          console.error('Failed to load user:', error);
          this.loading = false;
        }
      });
  }

  private populateForms(user: User) {
    // Personal Info
    this.personalInfoForm.patchValue({
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      phone: user.phone || '',
      whatsappPhone: user.whatsappPhone || '',
      language: user.language
    });

    // Notifications
    this.notificationForm.patchValue({
      emailNotifications: user.emailNotifications,
      whatsappNotifications: user.whatsappNotifications,
      inAppNotifications: user.inAppNotifications,
      notificationStartTime: user.notificationStartTime || '08:00',
      notificationEndTime: user.notificationEndTime || '20:00'
    });

    // Disable email field (cannot change own email)
    this.personalInfoForm.get('email')?.disable();
  }

  private loadMockedActivity() {
    // Mock recent activities
    this.recentActivities = [
      {
        type: 'login',
        title: 'Successful Login',
        description: 'Logged in from Chrome on Windows 11',
        timestamp: new Date(),
        icon: 'log-in',
        variant: 'success'
      },
      {
        type: 'update',
        title: 'Profile Updated',
        description: 'Updated personal information',
        timestamp: new Date(Date.now() - 86400000 * 2),
        icon: 'edit',
        variant: 'info'
      },
      {
        type: 'password',
        title: 'Password Changed',
        description: 'Password was successfully updated',
        timestamp: new Date(Date.now() - 86400000 * 15),
        icon: 'key',
        variant: 'warning'
      },
      {
        type: 'security',
        title: '2FA Enabled',
        description: 'Two-factor authentication activated',
        timestamp: new Date(Date.now() - 86400000 * 30),
        icon: 'shield',
        variant: 'primary'
      }
    ];
  }

  // ==================== EDIT ACTIONS ====================

  startEditPersonalInfo() {
    this.editingPersonalInfo = true;
  }

  cancelEditPersonalInfo() {
    this.editingPersonalInfo = false;
    if (this.currentUser) {
      this.populateForms(this.currentUser);
    }
  }

  async savePersonalInfo() {
    if (this.personalInfoForm.invalid || !this.currentUser) return;

    this.saving = true;
    const formData = this.personalInfoForm.getRawValue();

    const updateRequest: UserUpdateRequest = {
      firstName: formData.firstName,
      lastName: formData.lastName,
      phone: formData.phone,
      whatsappPhone: formData.whatsappPhone,
      language: formData.language
    };

    this.usersService.updateUser(this.currentUser.id, updateRequest)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updatedUser) => {
          this.currentUser = updatedUser;
          this.editingPersonalInfo = false;
          this.saving = false;
          this.toastService.success('Personal information updated successfully', 'Success');
        },
        error: (error) => {
          console.error('Failed to update user:', error);
          this.saving = false;
        }
      });
  }

  startEditNotifications() {
    this.editingNotifications = true;
  }

  cancelEditNotifications() {
    this.editingNotifications = false;
    if (this.currentUser) {
      this.populateForms(this.currentUser);
    }
  }

  async saveNotifications() {
    if (this.notificationForm.invalid || !this.currentUser) return;

    this.saving = true;
    const formData = this.notificationForm.value;

    const updateRequest: UserUpdateRequest = {
      emailNotifications: formData.emailNotifications,
      whatsappNotifications: formData.whatsappNotifications,
      inAppNotifications: formData.inAppNotifications,
      notificationStartTime: formData.notificationStartTime,
      notificationEndTime: formData.notificationEndTime
    };

    this.usersService.updateUser(this.currentUser.id, updateRequest)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (updatedUser) => {
          this.currentUser = updatedUser;
          this.editingNotifications = false;
          this.saving = false;
          this.toastService.success('Notification settings updated successfully', 'Success');
        },
        error: (error) => {
          console.error('Failed to update notifications:', error);
          this.saving = false;
        }
      });
  }

  // ==================== PASSWORD CHANGE ====================

  openChangePasswordModal() {
    this.changePasswordForm.reset();
    this.changePasswordModal.open();
  }

  togglePasswordVisibility(field: 'current' | 'new' | 'confirm') {
    if (field === 'current') {
      this.showCurrentPassword = !this.showCurrentPassword;
    } else if (field === 'new') {
      this.showNewPassword = !this.showNewPassword;
    } else {
      this.showConfirmPassword = !this.showConfirmPassword;
    }
  }

  private setupPasswordStrengthWatcher() {
    this.changePasswordForm.get('newPassword')?.valueChanges
      .pipe(takeUntil(this.destroy$))
      .subscribe(password => {
        if (password) {
          this.passwordStrength = PasswordValidators.calculateStrength(password);
          this.passwordStrengthLabel = PasswordValidators.getStrengthLabel(this.passwordStrength);
          this.passwordStrengthColor = PasswordValidators.getStrengthColor(this.passwordStrength);
        } else {
          this.passwordStrength = 0;
          this.passwordStrengthLabel = '';
          this.passwordStrengthColor = '';
        }
      });
  }

  async changePassword() {
    if (this.changePasswordForm.invalid || !this.currentUser) return;

    this.saving = true;

    // Mock password change service (you should implement this)
    const formData = this.changePasswordForm.value;

    // Simulated API call
    setTimeout(() => {
      this.saving = false;
      this.changePasswordModal.close();
      this.toastService.success('Password changed successfully', 'Success');
      this.changePasswordForm.reset();
    }, 1500);
  }

  // ==================== AVATAR UPLOAD (FIXED) ====================

openUploadAvatarModal() {
  // Reset dello stato prima di aprire la modale
  this.resetAvatarUpload();
  this.uploadAvatarModal.open();
}

onAvatarFileSelected(event: any) {
  const file = event.target.files[0];
  if (file) {
    // Validazione dimensione file (2MB max)
    const maxSize = 2 * 1024 * 1024; // 2MB in bytes
    if (file.size > maxSize) {
      this.toastService.error('File size must be less than 2MB', 'Error');
      this.resetAvatarUpload();
      return;
    }

    // Validazione tipo file
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif'];
    if (!validTypes.includes(file.type)) {
      this.toastService.error('Only JPG, PNG and GIF files are allowed', 'Error');
      this.resetAvatarUpload();
      return;
    }

    this.selectedAvatarFile = file;

    // Preview
    const reader = new FileReader();
    reader.onload = (e: any) => {
      this.avatarPreview = e.target.result;
    };
    reader.readAsDataURL(file);
  }
}

async uploadAvatar() {
  if (!this.selectedAvatarFile || !this.currentUser) return;

  this.uploadingAvatar = true;

  // Mock upload service (you should implement file upload)
  setTimeout(() => {
    // Simulate avatar URL update
    if (this.avatarPreview && this.currentUser) {
      this.currentUser.avatar = this.avatarPreview;
    }

    this.uploadingAvatar = false;
    this.uploadAvatarModal.close();
    this.toastService.success('Avatar uploaded successfully', 'Success');
    
    // Reset DOPO il salvataggio
    this.resetAvatarUpload();
  }, 2000);
}

// NUOVO METODO: Resetta tutto lo stato dell'upload avatar
private resetAvatarUpload() {
  this.selectedAvatarFile = null;
  this.avatarPreview = null;
  this.uploadingAvatar = false;
  
  // Reset anche l'input file nel DOM (importante!)
  const fileInput = document.getElementById('avatarFileInput') as HTMLInputElement;
  if (fileInput) {
    fileInput.value = '';
  }
}

  // ==================== HELPERS ====================

  getRoleColor(role: string): 'success' | 'primary' | 'secondary' {
    const roleMap: { [key: string]: 'success' | 'primary' | 'secondary' } = {
      'ADMIN': 'success',
      'OPERATOR': 'primary',
      'VIEWER': 'secondary'
    };
    return roleMap[role] || 'secondary';
  }

  formatLocation(location: Location): string {
    const option = this.locationOptions.find(o => o.value === location);
    return option ? option.label : location;
  }

  formatLastLogin(date: Date | undefined): string {
    if (!date) return 'Never';
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} minute${diffMins === 1 ? '' : 's'} ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours === 1 ? '' : 's'} ago`;
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 30) return `${diffDays} days ago`;
    return date.toLocaleDateString('en-US');
  }

  getPasswordErrorMessage(): string {
    const passwordControl = this.changePasswordForm.get('newPassword');
    if (!passwordControl?.errors || !passwordControl.touched) return '';
    if (passwordControl.errors['required']) return 'Password is required';
    if (passwordControl.errors['minlength']) return 'Password must be at least 8 characters';
    if (passwordControl.errors['uppercase']) return 'Password must contain at least one uppercase letter';
    if (passwordControl.errors['lowercase']) return 'Password must contain at least one lowercase letter';
    if (passwordControl.errors['number']) return 'Password must contain at least one number';
    if (passwordControl.errors['special']) return 'Password must contain at least one special character';
    return '';
  }

  getConfirmPasswordErrorMessage(): string {
    const confirmPasswordControl = this.changePasswordForm.get('confirmPassword');
    if (!confirmPasswordControl?.errors || !confirmPasswordControl.touched) return '';
    if (confirmPasswordControl.errors['required']) return 'Please confirm your password';
    if (confirmPasswordControl.errors['passwordMismatch']) return 'Passwords do not match';
    return '';
  }

  getChangePasswordModalButtons(): ModalButton[] {
    return [
      {
        text: 'Cancel',
        type: 'secondary',
        size: 'sm',
        class: 'btn--outline',
        icon: 'x',
        isVisible: !this.saving,
        closeOnClick: true
      },
      {
        text: 'Change Password',
        type: 'primary',
        size: 'sm',
        icon: 'check',
        disabled: this.changePasswordForm.invalid || this.saving,
        isVisible: true,
        closeOnClick: false,
        onClick: () => {
          this.changePassword();
        }
      }
    ];
  }

getUploadAvatarModalButtons(): ModalButton[] {
  return [
    {
      text: 'Cancel',
      type: 'secondary',
      size: 'sm',
      class: 'btn--outline',
      icon: 'x',
      isVisible: !this.uploadingAvatar,
      closeOnClick: false, // Cambiato a false per gestire manualmente
      onClick: () => {
        this.resetAvatarUpload(); // Reset prima di chiudere
        this.uploadAvatarModal.close();
      }
    },
    {
      text: 'Upload',
      type: 'primary',
      size: 'sm',
      icon: 'upload',
      disabled: !this.selectedAvatarFile || this.uploadingAvatar,
      isVisible: true,
      closeOnClick: false,
      onClick: () => {
        this.uploadAvatar();
      }
    }
  ];
}

}
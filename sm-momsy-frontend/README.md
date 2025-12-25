# 🎨 SM Momsy Frontend

Modern, responsive frontend built with Angular 19 and TypeScript.

---

## 🛠️ Tech Stack

- **Angular 19** (Standalone Components)
- **TypeScript 5.7**
- **SCSS** with modular architecture
- **Feather Icons** for UI icons
- **OpenAPI Generator CLI** for type-safe API client
- **PWA** (Service Worker - experimental)
- **Responsive Design** - Mobile-first approach

---

## ✨ Features

- ✅ Modern standalone component architecture
- ✅ Type-safe API client generated from backend OpenAPI spec
- ✅ JWT-based authentication with auto-refresh
- ✅ Role-based access control (directives and guards)
- ✅ Permission-based UI rendering
- ✅ Real-time WebSocket notifications
- ✅ Responsive design (desktop and mobile)
- ✅ PWA support (experimental)
- ✅ CSRF protection
- ✅ Comprehensive form validation

---

## 📋 Prerequisites

- **Node.js 18+** - [Download](https://nodejs.org/)
- **npm** (comes with Node.js)
- **Angular CLI 19** (optional, but recommended)
- **Backend running** on http://localhost:8080
- **Visual Studio Code** (recommended)

---

## 🚀 Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Generate Backend API Client

**Important:** Must be done before first run or after backend API changes.

```bash
# Ensure backend is running on localhost:8080
npm run generate-sm-client-from-url
```

This generates a TypeScript client in `src/app/clients/sm/` from the backend's OpenAPI specification.

### 3. Start Development Server

```bash
npm start
# or
ng serve
```

The application will be available at: http://localhost:4200

### 4. Login

Use the default admin credentials:
```
Email: admin@sm.com
Password:Admin@sm2026!1
```

---

## 📦 npm Scripts

### Development

```bash
npm start                              # Start dev server (http://localhost:4200)
npm run watch                          # Build in watch mode
```

### Building

```bash
npm run build                          # Production build
npm run build:pwa                      # Production PWA build
```

### Testing

```bash
npm test                               # Run unit tests
npm run test:watch                     # Run tests in watch mode
```

### API Client Generation

```bash
# Generate from running backend (preferred)
npm run generate-sm-client-from-url

# Generate from local OpenAPI file
npm run generate-sm-client-from-file
```

### PWA Testing

```bash
npm run serve:pwa                      # Serve PWA with HTTPS
```

Requires certificate files in `cert/` directory.

---

## 🔌 API Client Generation

### Overview

The frontend uses **OpenAPI Generator CLI** to generate a type-safe TypeScript client from the backend's OpenAPI specification.

### When to Regenerate

Regenerate the client whenever:
- Backend API changes (new endpoints, modified DTOs)
- First time setup
- After pulling backend changes

### Generation Process

**1. Ensure backend is running:**
```bash
# Backend should be accessible at http://localhost:8080
curl http://localhost:8080/api-docs
```

**2. Generate client:**
```bash
npm run generate-sm-client-from-url
```

**3. Client is generated in:**
```
src/app/clients/sm/
├── api/                    # API service classes
│   ├── authentication.service.ts
│   ├── user-management.service.ts
│   ├── track-container.service.ts
│   └── ...
├── model/                  # TypeScript interfaces
│   ├── user-response.ts
│   ├── login-request.ts
│   ├── tracking-response.ts
│   └── ...
├── configuration.ts        # API configuration
└── index.ts               # Public exports
```

### Using Generated Client

**In services:**

```typescript
import { AuthenticationService, LoginRequest, AuthResponse } from '@app/clients/sm';

@Injectable({ providedIn: 'root' })
export class AuthService {
  constructor(private authApi: AuthenticationService) {}
  
  login(email: string, password: string): Observable<AuthResponse> {
    const request: LoginRequest = { email, password };
    return this.authApi.login(request);
  }
}
```

**In components:**

```typescript
import { UserManagementService, UserResponse } from '@app/clients/sm';

@Component({...})
export class UsersComponent {
  constructor(private userApi: UserManagementService) {}
  
  loadUsers(): void {
    this.userApi.getAllUsers().subscribe({
      next: (users: UserResponse[]) => {
        this.users = users;
      }
    });
  }
}
```

### Configuration

Client generation is configured in `package.json`:

```json
{
  "scripts": {
    "generate-sm-client-from-url": "npx openapi-generator-cli generate -i http://localhost:8080/api-docs -g typescript-angular -o ./src/app/clients/sm --additional-properties fileNaming=kebab-case,withInterfaces=true,ngVersion=19.2.0"
  }
}
```

**Parameters:**
- `-i`: Input OpenAPI spec URL
- `-g`: Generator (typescript-angular)
- `-o`: Output directory
- `--additional-properties`: Customization options

---

## 🎨 Project Structure

```
src/
├── app/
│   ├── clients/                    # Generated API clients
│   │   ├── sm/                     # Backend API client
│   │   └── SMClient.ts            # Client wrapper
│   ├── components/
│   │   ├── shared/                 # Reusable UI components
│   │   │   ├── modal/
│   │   │   ├── dropdown/
│   │   │   ├── pagination/
│   │   │   └── ...
│   │   ├── pages/                  # Page components
│   │   │   ├── users/
│   │   │   ├── track-container/
│   │   │   ├── audit/
│   │   │   └── ...
│   │   ├── login/
│   │   ├── sidebar/
│   │   └── main-layout/
│   ├── services/                   # Business logic services
│   │   ├── auth.service.ts
│   │   ├── users.service.ts
│   │   ├── tracking.service.ts
│   │   └── ...
│   ├── guards/                     # Route guards
│   │   ├── auth.guard.ts
│   │   └── guest.guard.ts
│   ├── interceptors/               # HTTP interceptors
│   │   ├── auth.interceptor.ts    # JWT token injection
│   │   └── error.interceptor.ts   # Global error handling
│   ├── directives/                 # Custom directives
│   │   ├── has-role.directive.ts
│   │   ├── has-permission.directive.ts
│   │   └── ...
│   ├── pipes/                      # Custom pipes
│   │   ├── has-role.pipe.ts
│   │   ├── has-permission.pipe.ts
│   │   └── italian-date.pipe.ts
│   ├── models/                     # TypeScript models
│   ├── utils/                      # Utility functions
│   ├── app.routes.ts              # Route configuration
│   └── app.config.ts              # Application configuration
├── assets/
│   ├── images/                     # Images and logos
│   ├── scss/                       # Global styles
│   │   ├── abstracts/             # Variables, mixins
│   │   ├── base/                  # Reset, typography
│   │   ├── components/            # Component styles
│   │   ├── layout/                # Layout styles
│   │   └── themes/                # Theme configurations
│   └── i18n/                      # Internationalization (planned)
└── environments/
    └── environment.ts             # Environment configuration
```

---

## 🔐 Authentication & Authorization

### Authentication Service

The `AuthService` wraps the generated client and provides:
- Login/logout functionality
- Token management (localStorage)
- Auto token refresh
- Current user state

**Example:**

```typescript
@Injectable({ providedIn: 'root' })
export class AuthService {
  private currentUserSubject = new BehaviorSubject<User | null>(null);
  
  constructor(
    private authApi: AuthenticationService,
    private router: Router
  ) {
    this.loadCurrentUser();
  }
  
  login(email: string, password: string): Observable<AuthResponse> {
    return this.authApi.login({ email, password }).pipe(
      tap(response => {
        this.storeTokens(response);
        this.loadCurrentUser();
      })
    );
  }
  
  logout(): void {
    localStorage.removeItem('access_token');
    localStorage.removeItem('refresh_token');
    this.currentUserSubject.next(null);
    this.router.navigate(['/login']);
  }
  
  getCurrentUser(): User | null {
    return this.currentUserSubject.value;
  }
  
  hasRole(role: string): boolean {
    const user = this.getCurrentUser();
    return user?.role === role;
  }
  
  hasPermission(resource: string, action: string): boolean {
    const user = this.getCurrentUser();
    return user?.permissions?.some(p => 
      p.resource === resource && p.action === action
    ) ?? false;
  }
}
```

### Role-Based Directives

**Usage in templates:**

```html
<!-- Show only to admins -->
<button *hasRole="'ADMIN'" (click)="deleteUser()">
  Delete User
</button>

<!-- Show to multiple roles -->
<div *hasRole="['ADMIN', 'OPERATOR']">
  Admin/Operator content
</div>

<!-- Permission-based -->
<button *hasPermission="{resource: 'users', action: 'create'}">
  Create User
</button>
```

### Permission Pipes

**Usage in templates:**

```html
<!-- Check permission in *ngIf -->
<button *ngIf="'users' | hasPermission:'create'">
  Create User
</button>

<!-- Check role in *ngIf -->
<div *ngIf="'ADMIN' | hasRole">
  Admin Panel
</div>
```

### Route Guards

**In routes:**

```typescript
export const routes: Routes = [
  {
    path: 'admin',
    component: AdminComponent,
    canActivate: [AuthGuard],
    data: { roles: ['ADMIN'] }
  },
  {
    path: 'login',
    component: LoginComponent,
    canActivate: [GuestGuard] // Only for non-authenticated users
  }
];
```

---

## 🔧 CSRF Protection

The application implements CSRF protection for state-changing operations.

**Automatic CSRF token handling:**

```typescript
// AuthService automatically fetches and includes CSRF token
async getCsrfToken(): Promise<void> {
  const response = await this.http.get<any>('/api/v1/csrf/token').toPromise();
  this.csrfToken = response.token;
}

// Token is automatically included in POST/PUT/DELETE requests
createUser(userData: any): Observable<any> {
  return this.http.post('/api/v1/users', userData, {
    headers: {
      'X-XSRF-TOKEN': this.csrfToken,
      'Authorization': `Bearer ${this.getAccessToken()}`
    }
  });
}
```

---

## 📱 PWA Features (Experimental)

### Service Worker

Configured in `ngsw-config.json` for:
- App shell caching
- Asset caching
- Data caching strategies

### Installation Prompt

```typescript
@Component({...})
export class PwaPromptComponent {
  installPrompt: any;
  
  @HostListener('window:beforeinstallprompt', ['$event'])
  onBeforeInstallPrompt(event: Event) {
    event.preventDefault();
    this.installPrompt = event;
    this.showInstallButton = true;
  }
  
  installPwa(): void {
    this.installPrompt.prompt();
  }
}
```

### Testing PWA

```bash
# Build PWA
npm run build:pwa

# Serve with HTTPS (required for PWA)
npm run serve:pwa

# Access at: https://localhost:8080
```

---

## 🎨 Styling

### SCSS Architecture

Follows a modular SCSS architecture:

```
assets/scss/
├── abstracts/
│   ├── _variables.scss    # Colors, spacing, breakpoints
│   ├── _mixins.scss       # Reusable mixins
│   └── _functions.scss    # SCSS functions
├── base/
│   ├── _reset.scss        # CSS reset
│   ├── _typography.scss   # Font styles
│   └── _animations.scss   # Keyframe animations
├── components/
│   ├── _buttons.scss
│   ├── _forms.scss
│   ├── _modals.scss
│   └── ...
├── layout/
│   └── _grid.scss
└── themes/
    └── _default.scss
```

### Using Variables

```scss
// In component SCSS
@import 'abstracts/variables';

.my-component {
  color: var(--color-primary);
  padding: var(--spacing-md);
  
  @include respond-to('mobile') {
    padding: var(--spacing-sm);
  }
}
```

---

## 🧪 Testing

### Run Tests

```bash
npm test
```

### Test Configuration

Configured in `angular.json` and `tsconfig.spec.json`.

---

## 🏗️ Building for Production

### Standard Build

```bash
npm run build
```

Output: `dist/sm-momsy/`

### PWA Build

```bash
npm run build:pwa
```

Includes Service Worker for offline support.

### Build Options

```bash
# Production build with optimization
ng build --configuration=production

# Build with specific base href
ng build --base-href=/app/

# Build with source maps
ng build --source-map
```

---

## 🐛 Troubleshooting

### Cannot Generate API Client

**Issue:** `generate-sm-client-from-url` fails

**Solutions:**
1. Ensure backend is running: `curl http://localhost:8080/api-docs`
2. Check backend OpenAPI endpoint is accessible
3. Verify OpenAPI Generator CLI is installed: `npx openapi-generator-cli version`

### Port 4200 Already in Use

```bash
# Use different port
ng serve --port 4201

# Or kill existing process
# Windows:
netstat -ano | findstr :4200
taskkill /PID <PID> /F

# Linux/Mac:
lsof -ti:4200 | xargs kill -9
```

### API Calls Failing

1. Check backend is running
2. Verify CORS configuration in backend
3. Check browser console for errors
4. Ensure JWT token is being sent (Network tab)

### Cannot Login

1. Verify backend credentials
2. Check network requests in browser DevTools
3. Ensure CORS is properly configured
4. Check backend logs

---

## 📚 Additional Resources

- [Architecture Documentation](../docs/architecture.md)
- [Complete Setup Guide](../docs/setup.md)
- [Backend README](../sm-momsy-backend/README.md)
- [Infrastructure README](../infrastructure/README.md)
- [Angular Documentation](https://angular.dev/)
- [OpenAPI Generator](https://openapi-generator.tech/)

---

## 🤝 Contributing

When contributing:
1. Follow Angular style guide
2. Regenerate API client if backend changes
3. Add tests for new features
4. Update documentation
5. Use meaningful commit messages

---

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](../LICENSE) file for details.
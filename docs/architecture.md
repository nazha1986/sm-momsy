# 🏗️ Architecture

## Technology Stack

### Backend
- **Framework**: Spring Boot 3.5.6
- **Language**: Java 21
- **Database**: PostgreSQL 16 with JSONB and array support
- **Cache**: Redis 7+
- **Build Tool**: Gradle 8.x
- **API Clients**: OpenAPI Generator for carrier integrations
- **Container Orchestration**: Kubernetes (Rancher Desktop for local development)

### Frontend
- **Framework**: Angular 19 (Standalone Components)
- **Language**: TypeScript
- **Styling**: SCSS with modular architecture
- **Icons**: Feather Icons
- **PWA**: Service Worker enabled (experimental)
- **API Client**: OpenAPI Generator CLI
- **Responsive**: Mobile-first design

### Infrastructure
- **Container Orchestration**: Kubernetes via Rancher Desktop
- **Database**: PostgreSQL 15+ deployed on Kubernetes
- **Cache**: Redis 7+ deployed on Kubernetes
- **Infrastructure as Code**: Helm Charts (Bitnami)
- **Task Automation**: Taskfile for deployment automation

### Mock Server
- **Runtime**: Node.js
- **Purpose**: Simulate carrier API responses for testing without real API access

---

## 📁 Project Structure

```
sm-momsy/
├── sm-momsy-backend/           # Spring Boot backend
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/             # Java source code
│   │   │   │   └── com/sm/oms/
│   │   │   │       ├── client/       # Generated carrier API clients
│   │   │   │       │   ├── maersk/
│   │   │   │       │   ├── msc/
│   │   │   │       │   └── hapag/
│   │   │   │       ├── config/       # Configuration classes
│   │   │   │       ├── controller/   # REST controllers
│   │   │   │       ├── domain/       # Entities and repositories
│   │   │   │       ├── dto/          # DTOs and mappers
│   │   │   │       ├── security/     # Security & JWT
│   │   │   │       ├── service/      # Business logic
│   │   │   │       └── integration/  # Carrier integrations
│   │   │   └── resources/        # Configuration files
│   │   │       ├── application.yml
│   │   │       ├── openapi/      # Carrier OpenAPI specs
│   │   │       └── db/migration/ # Database migrations
│   │   └── test/
│   ├── build.gradle              # Gradle build configuration
│   └── README.md
│
├── sm-momsy-frontend/          # Angular frontend
│   ├── src/
│   │   ├── app/                  # Application code
│   │   │   ├── clients/          # Generated API client
│   │   │   │   └── sm/           # Backend API client
│   │   │   ├── components/       # UI components
│   │   │   ├── services/         # Angular services
│   │   │   ├── guards/           # Route guards
│   │   │   ├── interceptors/     # HTTP interceptors
│   │   │   └── models/           # TypeScript models
│   │   ├── assets/               # Images, styles
│   │   ├── environments/         # Environment configs
│   │   └── swagger-specs/        # OpenAPI specs for client generation
│   ├── package.json
│   ├── angular.json
│   └── README.md
│
├── sm-server-mock/             # Mock carrier APIs
│   ├── app-carriers.js          # Mock server implementation
│   ├── package.json
│   └── README.md
│
├── infrastructure/             # Kubernetes infrastructure
│   ├── README.md
│   ├── Taskfile.yml            # Task automation
│   ├── values/
│   │   ├── sm-momsy-postgresql-values.yaml
│   │   └── sm-momsy-redis-values.yaml
│   └── manifests/
│       └── sm-momsy-postgresql-volume.yaml
│
├── docs/                       # Documentation
│   ├── images/                 # Screenshots and GIFs
│   ├── architecture.md         # This file
│   └── setup.md               # Complete setup guide
│
├── README.md                   # Main README
├── LICENSE                     # MIT License
└── .gitignore
```

---

## 🔄 Data Flow

### User Authentication Flow
```
User → Angular → Spring Boot → PostgreSQL
                      ↓
                   Redis (Session)
                      ↓
                   JWT Token
```

### Container Tracking Flow
```
User Request → Angular → Spring Boot → Carrier Adapter
                                            ↓
                        ┌──────────────────┴────────────────────┐
                        ↓                   ↓                    ↓
                   Maersk API          MSC API           Hapag-Lloyd API
                        ↓                   ↓                    ↓
                        └──────────────────┬────────────────────┘
                                           ↓
                              Standardized Tracking Data
                                           ↓
                         PostgreSQL + Redis (Cache)
                                           ↓
                                   WebSocket Updates
                                           ↓
                                    Angular Frontend
```

---

## 🔌 API Integration

### Carrier API Clients
The backend uses **OpenAPI Generator** to create type-safe Java clients for carrier APIs:

- **Maersk Line**: Generated from `maersk-api.yaml`
- **MSC**: Generated from `msc-api.json`
- **Hapag-Lloyd**: Generated from `hapag-lloyd.yaml`

Clients are generated during build and stored in `build/generated/openapi/`.

### Frontend API Client
The frontend uses **OpenAPI Generator CLI** to create TypeScript client from backend OpenAPI spec:
- Generated from backend's Swagger/OpenAPI endpoint
- Located in `src/app/clients/sm/`

---

## 💾 Data Persistence

### PostgreSQL
- **Primary database** for all application data
- Uses JSONB for flexible permission structures
- Array types for multi-value fields
- UUID primary keys
- Full-text search capabilities

### Redis
- **Session management** with Spring Session
- **Caching layer** for frequently accessed data
- **Real-time data** for WebSocket notifications
- TTL-based cache invalidation

---

## 🔐 Security Architecture

```
Request → CORS Filter → JWT Filter → Security Config
                                           ↓
                                    Permission Check
                                           ↓
                                    Role Verification
                                           ↓
                                    Controller
```

**Security Features:**
- JWT-based stateless authentication
- Role-based access control (RBAC)
- Granular permission system
- Account lockout after failed attempts
- Password encryption with BCrypt
- CSRF protection

---

## 🌐 Real-time Updates

### WebSocket Architecture
```
Backend Event → WebSocket Handler → STOMP Protocol
                                           ↓
                              Topic: /topic/notifications
                                           ↓
                              User-specific: /user/{userId}/notifications
                                           ↓
                                    Angular Subscriber
```

**Use Cases:**
- Container status updates
- Alert notifications
- Real-time tracking changes
- System notifications

---

## 📊 Monitoring & Observability

### Backend
- Spring Boot Actuator endpoints
- Comprehensive logging (SLF4J + Logback)
- Audit logging for all critical operations
- Custom metrics and health checks

### Frontend
- PWA analytics (planned)
- Error tracking
- Performance monitoring

---

## 🚀 Deployment Architecture

### Local Development
```
Developer Machine
├── Rancher Desktop (Kubernetes)
│   ├── PostgreSQL Pod
│   ├── Redis Pod
│   └── (Application pods - optional)
├── Backend (Spring Boot)
└── Frontend (Angular Dev Server)
```

### Production (Planned)
```
Kubernetes Cluster
├── Ingress Controller
├── Backend Pods (3+ replicas)
├── Frontend (Static hosting)
├── PostgreSQL (StatefulSet)
└── Redis (StatefulSet)
```

---

## 🔄 CI/CD Pipeline (Planned)

```
Git Push → GitHub Actions
              ↓
       Build & Test
              ↓
       Docker Build
              ↓
       Push to Registry
              ↓
       Deploy to K8s
```

---

## 📈 Scalability Considerations

### Horizontal Scaling
- Backend can scale horizontally with load balancer
- Stateless JWT authentication enables multiple instances
- Redis for shared session state

### Caching Strategy
- Multi-level caching (Redis + in-memory)
- Cache invalidation on data updates
- TTL-based expiration

### Database Optimization
- Proper indexing on frequently queried fields
- Connection pooling (HikariCP)
- Query optimization with QueryDSL

---

## 🛠️ Development Tools

- **IDE**: Visual Studio Code (both frontend and backend)
- **Version Control**: Git
- **API Testing**: Swagger UI / Postman
- **Database Client**: pgAdmin / DBeaver
- **Redis Client**: RedisInsight
- **Container Management**: Rancher Desktop UI

---

## 📚 Additional Resources

- [Setup Guide](./setup.md) - Complete setup instructions
- [Backend README](../sm-momsy-backend/README.md) - Backend-specific docs
- [Frontend README](../sm-momsy-frontend/README.md) - Frontend-specific docs
- [Infrastructure README](../infrastructure/README.md) - Kubernetes setup
- [Mock Server README](../sm-server-mock/README.md) - Mock server usage
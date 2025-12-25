# 🔙 SM Momsy Backend

Modern, scalable backend built with Spring Boot 3.5.6, Java 21, and PostgreSQL 16.



## 🛠️ Tech Stack

- **Java 21** with modern features
- **Spring Boot 3.5.6**
- **PostgreSQL 16** with JSONB and array support
- **Redis 7+** for caching and session management
- **JWT** for stateless authentication
- **MapStruct** for DTO mapping
- **QueryDSL** for type-safe queries
- **SpringDoc OpenAPI** for API documentation
- **OpenAPI Generator** for carrier API clients
- **Gradle 8.x** as build tool



## ✨ Features

- ✅ JWT-based authentication and authorization
- ✅ Role-based access control (ADMIN, OPERATOR, VIEWER)
- ✅ Granular permission system
- ✅ User management with soft delete
- ✅ Redis caching and session management
- ✅ RESTful API with OpenAPI documentation
- ✅ Email notifications (async)
- ✅ WebSocket for real-time updates
- ✅ Carrier API integration (Maersk, MSC, Hapag-Lloyd)
- ✅ Container tracking with automatic updates
- ✅ Comprehensive audit logging
- ✅ Request validation and error handling



## 📋 Prerequisites

- **Java 21** - [Download](https://adoptium.net/)
- **Gradle 8.x** - Included via Gradle Wrapper
- **PostgreSQL 15+** - See [Infrastructure Setup](../infrastructure/README.md)
- **Redis 7+** - See [Infrastructure Setup](../infrastructure/README.md)
- **Visual Studio Code** (recommended)



## 🚀 Quick Start

### 1. Ensure Infrastructure is Running

Make sure PostgreSQL and Redis are deployed:

```bash
cd ../infrastructure
task status
```

If not running, deploy them:

```bash
task deploy
```

### 2. Configure Environment (Optional)

Edit `src/main/resources/application.yml` if needed, or use environment variables:

```bash
export DB_HOST=localhost
export DB_PORT=5432
export DB_NAME=sm_momsy_db
export DB_USERNAME=sm_momsy_user
export DB_PASSWORD=your_password

export REDIS_HOST=localhost
export REDIS_PORT=6379
```

### 3. Generate Carrier API Clients

**Important:** This step must be done before first run or after OpenAPI spec changes.

```bash
# Generate all carrier clients
./gradlew generateAllClients

# Or generate specific carriers
./gradlew generateMaerskClient
./gradlew generateMscClient
./gradlew generateHapagLloydClient
```

This generates Java clients in `build/generated/openapi/` from OpenAPI specifications located in `src/main/resources/openapi/`.

### 4. Run the Application

```bash
./gradlew bootRun
```

The application will start on `http://localhost:8080`

### 5. Access API Documentation

Open your browser and navigate to:
- **Swagger UI**: http://localhost:8080/swagger-ui.html
- **OpenAPI JSON**: http://localhost:8080/api-docs

### 6. Test with Default Admin

```
Email: admin@sm.com
Password:Admin@sm2026!1
```



## 🔌 API Endpoints

### Authentication
- `POST /api/v1/auth/login` - User login
- `POST /api/v1/auth/refresh` - Refresh access token
- `POST /api/v1/auth/logout` - User logout
- `GET /api/v1/auth/validate` - Validate token

### User Management
- `GET /api/v1/users` - Get all users (with filters)
- `GET /api/v1/users/{id}` - Get user by ID
- `POST /api/v1/users` - Create user (Admin only)
- `PUT /api/v1/users/{id}` - Update user (Admin only)
- `DELETE /api/v1/users/{id}` - Delete user (Admin only)
- `PATCH /api/v1/users/{id}/reset-password` - Reset password

### Container Tracking
- `GET /api/v1/tracking` - Get all trackings
- `GET /api/v1/tracking/{id}` - Get tracking details
- `POST /api/v1/tracking` - Create tracking
- `PUT /api/v1/tracking/{id}` - Update tracking
- `DELETE /api/v1/tracking/{id}` - Delete tracking
- `POST /api/v1/tracking/{id}/refresh` - Refresh from carrier

### Alerts
- `GET /api/v1/alerts` - Get all alerts
- `GET /api/v1/alerts/unread-count` - Get unread count
- `PATCH /api/v1/alerts/{id}/mark-read` - Mark as read

**Full API documentation:** http://localhost:8080/swagger-ui.html



## 🔧 OpenAPI Generator - Carrier Clients

### Overview

The backend uses OpenAPI Generator to create type-safe Java HTTP clients for carrier APIs. This ensures compile-time safety and reduces boilerplate code.

### OpenAPI Specifications

Located in `src/main/resources/openapi/`:

```
openapi/
├── maersk-api.yaml      # Maersk Line API
├── msc-api.json         # MSC API
└── hapag-lloyd.yaml     # Hapag-Lloyd API
```

### Gradle Tasks

**Generate all clients:**
```bash
./gradlew generateAllClients
```

**Generate specific carrier:**
```bash
./gradlew generateMaerskClient
./gradlew generateMscClient
./gradlew generateHapagLloydClient
```

**Clean generated code:**
```bash
./gradlew cleanGeneratedClients
```

### Generated Code Location

```
build/generated/openapi/src/main/java/com/sm/oms/client/
├── maersk/
│   ├── api/         # API interfaces
│   ├── model/       # DTOs
│   └── invoker/     # HTTP client
├── msc/
│   └── ...
└── hapag/
    └── ...
```

### Using Generated Clients

Clients are automatically configured as Spring beans:

```java
@Service
public class MaerskCarrierAdapter implements CarrierAdapter {
    
    private final EventsApi maerskApi;  // Auto-injected generated client
    
    @Override
    public StandardizedTrackingData fetchTracking(String trackingNumber) {
        Events response = maerskApi.get(trackingNumber);
        // Process response...
    }
}
```

### Configuration

Carrier clients are configured in `build.gradle`:

```gradle
task generateMaerskClient(type: GenerateTask) {
    generatorName = 'java'
    library = 'restclient'
    inputSpec = "$rootDir/src/main/resources/openapi/maersk-api.yaml"
    outputDir = "$buildDir/generated/openapi"
    
    apiPackage = 'com.sm.oms.client.maersk.api'
    modelPackage = 'com.sm.oms.client.maersk.model'
    invokerPackage = 'com.sm.oms.client.maersk.invoker'
    
    configOptions = [
        java8: 'false',
        dateLibrary: 'java8',
        useJakartaEe: 'true',
        library: 'restclient'
    ]
}
```

### Updating Carrier APIs

1. **Update OpenAPI spec** in `src/main/resources/openapi/`
2. **Regenerate client:**
   ```bash
   ./gradlew generateMaerskClient  # or specific carrier
   ```
3. **Rebuild project:**
   ```bash
   ./gradlew build
   ```



## 🗄️ Database

### Schema

The database schema is managed by Flyway migrations located in `src/main/resources/db/migration/`.

**Initial schema:** `initial_schema.sql`

### Port-Forward to Database

From the infrastructure directory:

```bash
cd ../infrastructure
task port-forward-postgres
```

Then connect to `localhost:5432`.

### Database Backup

```bash
kubectl exec -n sm-momsy postgresql-0 -- pg_dump -U sm_momsy_user sm_momsy_db > backup.sql
```



## ⚙️ Configuration

### Main Configuration

`src/main/resources/application.yml`

Key sections:
- **Database**: Connection settings
- **Redis**: Cache and session configuration
- **JWT**: Token settings
- **Carriers**: API credentials and endpoints
- **Email**: SMTP configuration
- **WebSocket**: Real-time updates

### Environment Variables

Override configuration with environment variables:

```bash
export DB_HOST=localhost
export DB_PORT=5432
export REDIS_HOST=localhost
export REDIS_PORT=6379
export JWT_SECRET=your-secret-key
export MAERSK_CONSUMER_KEY=your-key
export MAERSK_CONSUMER_SECRET=your-secret
```

### Profiles

- **dev** (default): Development profile
- **prod**: Production profile
- **test**: Testing profile

Change profile:

```bash
./gradlew bootRun --args='--spring.profiles.active=prod'
```

Or via environment:

```bash
export SPRING_PROFILES_ACTIVE=prod
./gradlew bootRun
```



## 🧪 Testing

### Run All Tests

```bash
./gradlew test
```

### Run with Coverage

```bash
./gradlew test jacocoTestReport
```

Reports in: `build/reports/jacoco/test/html/index.html`



## 🏗️ Building

### Build JAR

```bash
./gradlew bootJar
```

Output: `build/libs/sm-momsy-0.0.1-SNAPSHOT.jar`

### Run JAR

```bash
java -jar build/libs/sm-momsy-0.0.1-SNAPSHOT.jar
```

### Build for Production

```bash
./gradlew clean build -x test
```



## 📁 Project Structure

```
src/main/java/com/sm/oms/
├── audit/              # Audit logging
├── client/             # Generated carrier clients (build-time)
├── config/             # Configuration classes
│   ├── SecurityConfig
│   ├── RedisConfig
│   ├── CorsConfig
│   └── ...
├── controller/         # REST controllers
│   ├── AuthController
│   ├── UserController
│   ├── TrackingController
│   └── ...
├── domain/
│   ├── entity/         # JPA entities
│   └── repository/     # JPA repositories
├── dto/
│   ├── request/        # Request DTOs
│   ├── response/       # Response DTOs
│   └── mapper/         # MapStruct mappers
├── exception/          # Exception handling
│   ├── custom/         # Custom exceptions
│   └── GlobalExceptionHandler
├── integration/        # Carrier integrations
│   ├── carrier/        # Carrier adapters
│   └── model/          # Integration models
├── security/           # Security components
│   ├── jwt/            # JWT handling
│   └── permissions/    # Permission checking
├── service/            # Business logic
│   ├── impl/           # Service implementations
│   └── helper/         # Helper services
└── util/               # Utility classes
```



## 🔐 Security Features

- **BCrypt password hashing** (strength 12)
- **JWT tokens** with 24-hour expiration
- **Account lockout** after 5 failed attempts
- **CORS** configured for specific origins
- **SQL injection prevention** with JPA/QueryDSL
- **XSS protection** with input validation
- **CSRF protection** enabled



## 📊 Monitoring

### Actuator Endpoints

Available at `/actuator`:
- `/actuator/health` - Health check
- `/actuator/info` - Application info
- `/actuator/metrics` - Metrics

Access: http://localhost:8080/actuator



## 🐛 Troubleshooting

### Port Already in Use

```bash
# Windows
netstat -ano | findstr :8080
taskkill /PID <PID> /F

# Linux/Mac
lsof -ti:8080 | xargs kill -9
```

### Cannot Connect to Database

1. Ensure PostgreSQL pod is running: `kubectl get pods -n sm-momsy`
2. Port-forward: `cd ../infrastructure && task port-forward-postgres`
3. Check connection settings in `application.yml`

### Carrier Client Generation Fails

1. Check OpenAPI spec syntax
2. Clean and rebuild: `./gradlew clean build`
3. Check Gradle configuration in `build.gradle`

### Application Won't Start

1. Check logs for error messages
2. Verify Java version: `java -version` (should be 21)
3. Ensure all dependencies are resolved: `./gradlew dependencies`



## 📚 Additional Resources

- [Architecture Documentation](../docs/architecture.md)
- [Complete Setup Guide](../docs/setup.md)
- [Infrastructure README](../infrastructure/README.md)
- [Frontend README](../sm-momsy-frontend/README.md)
- Swagger UI: http://localhost:8080/swagger-ui.html



## 🤝 Contributing

When contributing:
1. Follow Java code conventions
2. Regenerate OpenAPI clients if specs change
3. Add tests for new features
4. Update documentation
5. Use meaningful commit messages



## 📄 License

This project is licensed under the MIT License - see the [LICENSE](../LICENSE) file for details.
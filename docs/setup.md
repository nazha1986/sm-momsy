# 🚀 SM Momsy - Complete Setup Guide

This guide will walk you through setting up the entire SM Momsy system from scratch.

---

## 📋 Prerequisites

Before you begin, ensure you have the following installed:

### Required Software

1. **Git** - Version control
   - Download: https://git-scm.com/downloads

2. **Java 21** - For backend
   - Download: https://adoptium.net/
   - Verify: `java -version`

3. **Node.js** (v18+) - For frontend and mock server
   - Download: https://nodejs.org/
   - Verify: `node -v` and `npm -v`

4. **Visual Studio Code** - Recommended IDE
   - Download: https://code.visualstudio.com/

5. **WSL 2** (Windows only)
   - Installation guide: https://learn.microsoft.com/en-us/windows/wsl/install

6. **Rancher Desktop** - For Kubernetes
   - Download: https://docs.rancherdesktop.io/getting-started/installation/
   - Enable Kubernetes in settings
   - Enable WSL integration (Windows)

7. **Task** - Task runner
   - See [Infrastructure README](../infrastructure/README.md#task-runner) for installation

### Recommended VS Code Extensions

**For Backend (Java):**
- Extension Pack for Java
- Spring Boot Extension Pack
- Gradle for Java

**For Frontend (Angular):**
- Angular Language Service
- ESLint
- Prettier

---

## 🔧 Quick Start

### 1. Clone the Repository

```bash
git clone https://github.com/nazha1986/sm-momsy.git
cd sm-momsy
```

---

## 🗄️ Infrastructure Setup

**Complete infrastructure setup with PostgreSQL and Redis on Kubernetes.**

📖 **[View Infrastructure Setup Guide →](../infrastructure/README.md)**

This includes:
- Installing prerequisites (WSL, Rancher Desktop, Task)
- Deploying PostgreSQL and Redis using Helm
- Verifying deployments
- Managing infrastructure with Taskfile

**Quick commands:**
```bash
cd infrastructure

# Deploy everything
task deploy

# Check status
task status

# View logs
task logs-postgres
task logs-redis
```

---

## 🔙 Backend Setup

**Complete backend setup with Spring Boot, Gradle, and carrier API clients.**

📖 **[View Backend Setup Guide →](../sm-momsy-backend/README.md)**

This includes:
- Project structure overview
- Generating carrier API clients with OpenAPI Generator
- Configuration and environment variables
- Running the application
- Testing with Swagger UI
- Database migrations

**Quick commands:**
```bash
cd sm-momsy-backend

# Generate carrier API clients
./gradlew generateAllClients

# Run application
./gradlew bootRun

# Access Swagger UI
# Open: http://localhost:8080/swagger-ui.html
```

---

## 🎨 Frontend Setup

**Complete frontend setup with Angular 19 and TypeScript.**

📖 **[View Frontend Setup Guide →](../sm-momsy-frontend/README.md)**

This includes:
- Installing dependencies
- Generating backend API client
- Development server
- Building for production
- PWA features

**Quick commands:**
```bash
cd sm-momsy-frontend

# Install dependencies
npm install

# Generate backend API client
npm run generate-sm-client-from-url

# Start development server
npm start

# Access application
# Open: http://localhost:4200
```

---

## 🎭 Mock Server Setup (Optional)

**Mock carrier APIs for testing without real API credentials.**

📖 **[View Mock Server Guide →](../sm-server-mock/README.md)**

This includes:
- Installing dependencies
- Running the mock server
- Using mock endpoints

**Quick commands:**
```bash
cd sm-server-mock

# Install dependencies
npm install

# Start mock server
node app-carriers.js

# Server runs on: http://localhost:8081
```

---

## ✅ Verification Checklist

After completing the setup, verify everything is working:

### Infrastructure
- [ ] PostgreSQL pod is running: `kubectl get pods -n sm-momsy`
- [ ] Redis pod is running: `kubectl get pods -n sm-momsy`
- [ ] Can connect to PostgreSQL: `task connect-postgres` (from infrastructure/)

### Backend
- [ ] Application starts without errors
- [ ] Swagger UI is accessible: http://localhost:8080/swagger-ui.html
- [ ] Can login with default admin credentials
- [ ] Database tables are created

### Frontend
- [ ] Application starts without errors
- [ ] Can access login page: http://localhost:4200
- [ ] Can login successfully
- [ ] API calls work (check Network tab)

### Optional: Mock Server
- [ ] Mock server is running on port 8081
- [ ] Mock endpoints respond correctly

---

## 🔑 Default Credentials

**Admin User:**
```
Email: admin@sm.com
Password:Admin@sm2026!1
```

**Database:**
```
Host: localhost (when port-forwarded)
Port: 5432
Database: sm_momsy_db
Username: sm_momsy_user
Password: (defined in infrastructure/values/sm-momsy-postgresql-values.yaml)
```

**Redis:**
```
Host: localhost (when port-forwarded)
Port: 6379
Password: (defined in infrastructure/values/sm-momsy-redis-values.yaml)
```

---

## 🎯 Complete Workflow

Here's the recommended order to start everything:

### 1. Start Infrastructure (First Time)
```bash
cd infrastructure
task deploy
task status  # Verify everything is running
```

### 2. Start Backend
```bash
cd sm-momsy-backend

# If first time or after OpenAPI spec changes
./gradlew generateAllClients

# Start application
./gradlew bootRun
```

### 3. Start Frontend
```bash
cd sm-momsy-frontend

# If first time or after backend API changes
npm run generate-sm-client-from-url

# Start development server
npm start
```

### 4. Start Mock Server (Optional)
```bash
cd sm-server-mock
node app-carriers.js
```

### 5. Access the Application
- Frontend: http://localhost:4200
- Backend API: http://localhost:8080/api/v1
- Swagger UI: http://localhost:8080/swagger-ui.html
- Mock Server: http://localhost:8081

---

## 🛠️ Development Workflow

### Making Changes to Backend API

1. Modify backend controllers/DTOs
2. Backend automatically regenerates OpenAPI spec
3. Regenerate frontend client:
   ```bash
   cd sm-momsy-frontend
   npm run generate-sm-client-from-url
   ```

### Working with Carrier APIs

1. Update OpenAPI specs in `sm-momsy-backend/src/main/resources/openapi/`
2. Regenerate clients:
   ```bash
   cd sm-momsy-backend
   ./gradlew generateAllClients
   ```
3. Rebuild project:
   ```bash
   ./gradlew build
   ```

### Database Changes

1. Create migration in `src/main/resources/db/migration/`
2. Restart backend (Flyway runs automatically)
3. Or run manually:
   ```bash
   kubectl exec -n sm-momsy postgresql-0 -- psql -U sm_momsy_user -d sm_momsy_db -f /path/to/migration.sql
   ```

---

## 🐛 Troubleshooting

### Infrastructure Issues

**Pods not starting:**
```bash
kubectl describe pod -n sm-momsy <pod-name>
kubectl logs -n sm-momsy <pod-name>
```

**Cannot connect to database:**
```bash
# Port-forward PostgreSQL
task port-forward-postgres  # From infrastructure/
```

### Backend Issues

**Port 8080 already in use:**
```bash
# Find and kill the process
# Windows:
netstat -ano | findstr :8080
taskkill /PID <PID> /F

# Linux/Mac:
lsof -ti:8080 | xargs kill -9
```

**Carrier client generation fails:**
- Check OpenAPI spec syntax
- Verify OpenAPI Generator plugin configuration
- Clean and rebuild: `./gradlew clean build`

### Frontend Issues

**Cannot generate backend client:**
- Ensure backend is running
- Check backend URL in package.json script
- Verify backend OpenAPI endpoint: http://localhost:8080/api-docs

**Port 4200 already in use:**
```bash
# Use different port
ng serve --port 4201
```

---

## 📚 Next Steps

After completing the setup:

1. **Explore the application** - Login and navigate through features
2. **Read the architecture** - Understand system design: [architecture.md](./architecture.md)
3. **Review component READMEs** - Detailed docs for each component
4. **Check API documentation** - Swagger UI for complete API reference
5. **Start development** - Begin building new features!

---

## 🆘 Getting Help

If you encounter issues:

1. Check component-specific READMEs
2. Review error messages carefully
3. Check logs (backend, frontend, infrastructure)
4. Verify all prerequisites are installed correctly
5. Ensure ports are not in use
6. Check GitHub Issues for similar problems

---

## 📞 Support

For questions or issues:
- 📧 Email: ahmad.nazha@libero.it
- 🐛 Issues: [GitHub Issues](https://github.com/nazha1986/sm-momsy/issues)
# 🏗️ Infrastructure Setup

This directory contains all Kubernetes configurations and deployment scripts for SM Momsy infrastructure components.

## 📋 Prerequisites

### Required Software

1. **WSL 2** (Windows Subsystem for Linux)
   - Install WSL: https://learn.microsoft.com/en-us/windows/wsl/install
   - Verify installation: `wsl --version`

2. **Rancher Desktop**
   - Download and install: https://docs.rancherdesktop.io/getting-started/installation/
   - Enable Kubernetes in Rancher Desktop settings
   - Ensure WSL integration is enabled

3. **Helm** (v3.8.0+)
   - Usually comes bundled with Rancher Desktop
   - Verify: `helm version`

4. **kubectl** (v1.23+)
   - Usually comes bundled with Rancher Desktop
   - Verify: `kubectl version --client`

5. **Task** (Task Runner)
   - **What is Task?** Task is a task runner / build tool that aims to be simpler and easier to use than GNU Make. It's written in Go and uses a simple YAML format for defining tasks.
   
   **Installation:**
   
   **On Windows (PowerShell as Administrator):**
   ```powershell
   # Using Chocolatey
   choco install go-task
   
   # Or using Scoop
   scoop install task
   ```
   
   **On Linux/WSL:**
   ```bash
   # Using snap
   sudo snap install task --classic
   
   # Or download binary directly
   sh -c "$(curl --location https://taskfile.dev/install.sh)" -- -d -b /usr/local/bin
   ```
   
   **Verify installation:**
   ```bash
   task --version
   ```
   
   **Documentation:** https://taskfile.dev/

---

## 📁 Directory Structure

```
infrastructure/
├── README.md                           # This file
├── Taskfile.yml                        # Task automation script
├── values/
│   ├── sm-momsy-postgresql-values.yaml # PostgreSQL configuration
│   └── sm-momsy-redis-values.yaml      # Redis configuration
└── manifests/
    └── sm-momsy-postgresql-volume.yaml # Persistent volume for PostgreSQL
```

**Note:** Helm charts are downloaded automatically from Bitnami repository and are not stored in version control.

---

## 🚀 Quick Start

### 1. Verify Prerequisites

```bash
# Check WSL
wsl --version

# Check Rancher Desktop is running
kubectl config current-context
# Should show: rancher-desktop

# Check Helm
helm version

# Check Task
task --version
```

### 2. Deploy Infrastructure

From the `infrastructure/` directory:

```bash
# Deploy PostgreSQL and Redis
task deploy

# This will:
# - Create the namespace 'sm-momsy'
# - Download latest Bitnami charts for PostgreSQL and Redis
# - Apply persistent volume for PostgreSQL
# - Install PostgreSQL with custom values
# - Install Redis with custom values
```

### 3. Verify Deployment

```bash
# Check all resources
kubectl get all -n sm-momsy

# Check PostgreSQL
kubectl get pods -n sm-momsy -l app.kubernetes.io/name=postgresql

# Check Redis
kubectl get pods -n sm-momsy -l app.kubernetes.io/name=redis

# View logs
kubectl logs -n sm-momsy -l app.kubernetes.io/name=postgresql
kubectl logs -n sm-momsy -l app.kubernetes.io/name=redis
```

---

## 🛠️ Available Tasks

View all available tasks:
```bash
task --list
```

### Main Tasks

| Task | Description |
|------|-------------|
| `task deploy` | Deploy complete infrastructure (PostgreSQL + Redis) |
| `task undeploy` | Remove all infrastructure components |
| `task status` | Check status of all components |
| `task logs-postgres` | View PostgreSQL logs |
| `task logs-redis` | View Redis logs |

---

## 🔧 Configuration

### PostgreSQL Configuration

Edit `values/sm-momsy-postgresql-values.yaml` to customize:
- Database name
- Username and password
- Resource limits
- Persistence settings

**Default credentials:**
- Database: `sm_momsy_db`
- Username: `sm_momsy_user`
- Password: (defined in values file)

### Redis Configuration

Edit `values/sm-momsy-redis-values.yaml` to customize:
- Redis password
- Resource limits
- Persistence settings

---

## 🔌 Connection Details

### PostgreSQL

**From within cluster:**
```
Host: postgresql.sm-momsy.svc.cluster.local
Port: 5432
Database: sm_momsy_db
```

**From host machine (port-forward):**
```bash
kubectl port-forward -n sm-momsy svc/postgresql 5432:5432
```

Then connect to `localhost:5432`

### Redis

**From within cluster:**
```
Host: redis-master.sm-momsy.svc.cluster.local
Port: 6379
```

**From host machine (port-forward):**
```bash
kubectl port-forward -n sm-momsy svc/redis-master 6379:6379
```

Then connect to `localhost:6379`

---

## 🗄️ Data Persistence

PostgreSQL uses a PersistentVolume defined in `manifests/sm-momsy-postgresql-volume.yaml`.

**Location on host:**
- Path is defined in the manifest file
- Data persists even if pods are deleted
- Data is lost only when PV is deleted

**Backup database:**
```bash
kubectl exec -n sm-momsy postgresql-0 -- pg_dump -U sm_momsy_user sm_momsy_db > backup.sql
```

**Restore database:**
```bash
kubectl exec -i -n sm-momsy postgresql-0 -- psql -U sm_momsy_user sm_momsy_db < backup.sql
```

---

## 🧹 Cleanup

To remove all infrastructure:

```bash
task undeploy
```

This will:
- Delete the namespace and all resources
- Uninstall Helm releases
- Remove persistent volumes

⚠️ **Warning:** This will delete all data stored in PostgreSQL and Redis.

---

## 🐛 Troubleshooting

### Pods not starting

```bash
# Check pod status
kubectl describe pod -n sm-momsy <pod-name>

# Check events
kubectl get events -n sm-momsy --sort-by='.lastTimestamp'
```

### Connection issues

```bash
# Test PostgreSQL connection
kubectl run -n sm-momsy psql-test --rm -i --tty --image postgres:15 -- psql -h postgresql.sm-momsy.svc.cluster.local -U sm_momsy_user -d sm_momsy_db

# Test Redis connection
kubectl run -n sm-momsy redis-test --rm -i --tty --image redis:7 -- redis-cli -h redis-master.sm-momsy.svc.cluster.local
```

### Rancher Desktop issues

1. Restart Rancher Desktop
2. Reset Kubernetes cluster (Settings → Kubernetes → Reset)
3. Verify WSL integration is enabled

---

## 📚 Additional Resources

- [Bitnami PostgreSQL Helm Chart](https://github.com/bitnami/charts/tree/main/bitnami/postgresql)
- [Bitnami Redis Helm Chart](https://github.com/bitnami/charts/tree/main/bitnami/redis)
- [Rancher Desktop Documentation](https://docs.rancherdesktop.io/)
- [Taskfile Documentation](https://taskfile.dev/)

---

## 🔐 Security Notes

⚠️ **Important:** The default configurations use simple passwords for local development. 

**For production:**
- Use strong, randomly generated passwords
- Store credentials in Kubernetes Secrets
- Enable TLS/SSL for database connections
- Configure proper network policies
- Regular backup strategy
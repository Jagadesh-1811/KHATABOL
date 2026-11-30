# Khatabol (chai-tapri-os) - Docker Deployment Guide

Khatabol provides a multi-stage Docker setup supporting both **Production (Optimized runner)** and **Development (Hot-Reload)** workflows.

---

## 📁 Files Included

- [Dockerfile](file:///d:/kathavani/chai-tapri-os/Dockerfile): Multi-stage build (`deps`, `dev`, `builder`, `runner`).
- [docker-compose.yml](file:///d:/kathavani/chai-tapri-os/docker-compose.yml): Unified Docker compose definition with production and dev profiles.
- [.dockerignore](file:///d:/kathavani/chai-tapri-os/.dockerignore): Excludes `node_modules`, `.next`, cache, and local logs from Docker build contexts.

---

## 🚀 Usage

### 1. Production Mode (Default)
Runs an optimized production build with the unprivileged `nextjs` user and healthcheck:

```bash
# Build and run in background
docker compose --env-file .env.local up -d --build

# View logs
docker compose logs -f app

# Stop the container
docker compose down
```

The app will be available at: **`http://localhost:3000`**

---

### 2. Development Mode (Live Hot-Reloading)
Runs `npm run dev` with live workspace mounting so code changes reflect immediately without rebuilding:

```bash
# Start development container with hot-reload
docker compose --env-file .env.local --profile dev up app-dev

# Stop development container
docker compose --profile dev down
```

---

### 3. Environment Variables
Docker uses your existing `.env.local` file directly via `--env-file .env.local`. Build-time public arguments (`NEXT_PUBLIC_*`) and runtime server keys (`SARVAM_API_KEY`, `FIREBASE_ADMIN_*`, etc.) are automatically passed through.

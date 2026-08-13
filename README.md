# Marketplace - Microservices Architecture (Frontend + Backend)

## What's implemented
- **Web Application course requirements**: responsive HTML/CSS, jQuery fade-in,
  search/filter, safe DOM rendering, localStorage listing CRUD, validated forms,
  and visitor/member/moderator interfaces.
- **Microservice architecture** with separate backend services:
  - `auth-service` (`POST /auth/login`)
  - `product-catalog-service` (`GET /products/:id`, `GET /products/:id/stock`)
  - `inquiry-service` (`POST /inquiries`) + serverless hook
  - `admin-service` (`GET /admin/analytics-stats`)
  - `api-gateway` (BFF) that exposes frontend-compatible `/api/*` REST routes
- **Frontend**: existing static site served by nginx.
- **REST communication**: frontend calls `/api/*`.
- **Image storage (GCS)**: `product-catalog-service` supports `IMAGE_STORAGE_MODE=gcs`
  and returns `imageUrl` built from `GCS_BUCKET_URL` and `GCS_BUCKET_NAME` env vars.
- **Docker**: included for each service + root `docker-compose.yml`.
- **Kubernetes**: manifests in `k8s/` (namespace/configmap/deployments/services/ingress).
- **Serverless component**: Cloud Run HTTP service in `serverless/inquiry-function/`.

## Local run (Docker)
```bash
docker compose up --build
```
- Frontend: http://localhost
- API gateway: http://localhost:4000

Any valid email with a password of at least six characters creates a demo
member account. `admin@marketplace.com` / `admin123` is the moderator account.
New demo accounts are stored in the auth service's memory and reset when its
container restarts.

## Local verification endpoints
- Health checks:
  - http://localhost:4000/healthz (gateway)
- Auth:
  - POST http://localhost:4000/api/auth/login

## Cloud deployment (GCP)
```bash
chmod +x deploy.sh
./deploy.sh
```
Provisions Artifact Registry, GCS bucket (images), Cloud Run (serverless inquiry),
and GKE cluster, then builds and deploys all containers.

## Kubernetes
1. Build/push images (handled by `deploy.sh`).
2. Apply manifests:
```bash
kubectl apply -f k8s/namespace.yaml
kubectl apply -f k8s/configmap.yaml
kubectl apply -f k8s/api-gateway.yaml
kubectl apply -f k8s/auth.yaml
kubectl apply -f k8s/product-catalog.yaml
kubectl apply -f k8s/inquiry.yaml
kubectl apply -f k8s/admin.yaml
kubectl apply -f k8s/frontend.yaml
kubectl apply -f k8s/ingress.yaml
```

## Cloud Run (serverless)
Service files are in `serverless/inquiry-function/`.
- `POST /`
- Inquiry payload: `{ inquiry: {...} }`

Set `INQUIRY_SERVERLESS_URL` in the ConfigMap to your Cloud Run service URL.

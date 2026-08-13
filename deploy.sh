#!/bin/bash
# deploy.sh — provision GCP resources and deploy the Marketplace app.
# Run from the project root:  chmod +x deploy.sh && ./deploy.sh
set -euo pipefail

# ── CONFIGURATION ──────────────────────────────────────────────────────────────
# Change SUFFIX if you get a "name already taken" error (lowercase, no dashes)
SUFFIX="mktpl"

REGION="us-central1"
ZONE="us-central1-a"
REPO="marketplace"
BUCKET="${SUFFIX}-images"
GKE_CLUSTER="marketplace-gke"

# ── GET PROJECT ID ─────────────────────────────────────────────────────────────
echo ""
echo "══════════════════════════════════════════════════════"
echo "  Marketplace – GCP Deployment"
echo "══════════════════════════════════════════════════════"
echo ""

echo "▶ Checking GCP login..."
gcloud auth print-access-token &>/dev/null || gcloud auth login

PROJECT_ID=$(gcloud config get-value project 2>/dev/null)
if [ -z "$PROJECT_ID" ]; then
  echo "No project set. Listing your projects:"
  gcloud projects list
  echo ""
  read -r -p "Enter your Project ID from the list above: " PROJECT_ID
  gcloud config set project "$PROJECT_ID"
fi

echo "  Using project: $PROJECT_ID"
REGISTRY="${REGION}-docker.pkg.dev/${PROJECT_ID}/${REPO}"

# ── ENABLE REQUIRED APIS ───────────────────────────────────────────────────────
echo "▶ Enabling GCP APIs (takes ~1 min)..."
gcloud services enable \
  artifactregistry.googleapis.com \
  container.googleapis.com \
  storage.googleapis.com \
  run.googleapis.com \
  --project "$PROJECT_ID" --quiet

# ── ARTIFACT REGISTRY (Docker image store) ────────────────────────────────────
echo "▶ Creating Artifact Registry: $REPO..."
gcloud artifacts repositories create "$REPO" \
  --repository-format=docker \
  --location="$REGION" \
  --project="$PROJECT_ID" \
  --quiet 2>/dev/null || echo "  (already exists)"

gcloud auth configure-docker "${REGION}-docker.pkg.dev" --quiet

# ── BUILD & PUSH DOCKER IMAGES ────────────────────────────────────────────────
echo "▶ Building and pushing images..."

docker build --platform linux/amd64 -t "${REGISTRY}/marketplace-frontend:latest" .
docker push "${REGISTRY}/marketplace-frontend:latest"

for SVC in api-gateway auth-service product-catalog-service inquiry-service admin-service; do
  echo "  → $SVC"
  docker build --platform linux/amd64 -t "${REGISTRY}/${SVC}:latest" "./services/${SVC}"
  docker push "${REGISTRY}/${SVC}:latest"
done

# ── CLOUD STORAGE (product images) ────────────────────────────────────────────
echo "▶ Creating Cloud Storage bucket: $BUCKET..."
gcloud storage buckets create "gs://${BUCKET}" \
  --location="$REGION" \
  --project="$PROJECT_ID" \
  --uniform-bucket-level-access 2>/dev/null || echo "  (already exists)"

gcloud storage buckets add-iam-policy-binding "gs://${BUCKET}" \
  --member="allUsers" --role="roles/storage.objectViewer" --quiet

echo "▶ Uploading product images..."
for IMG in proj/bike.jpg proj/laptop.svg proj/textbook.svg proj/listing-placeholder.svg; do
  gcloud storage cp "$IMG" "gs://${BUCKET}/$(basename "$IMG")" --quiet
  echo "  → uploaded $(basename "$IMG")"
done

BLOB_URL="https://storage.googleapis.com"
BLOB_CONTAINER="$BUCKET"

# ── CLOUD RUN (serverless inquiry handler) ────────────────────────────────────
echo "▶ Deploying serverless inquiry service to Cloud Run..."
docker build --platform linux/amd64 -t "${REGISTRY}/inquiry-function:latest" ./serverless/inquiry-function
docker push "${REGISTRY}/inquiry-function:latest"

gcloud run deploy inquiry-function \
  --image="${REGISTRY}/inquiry-function:latest" \
  --region="$REGION" \
  --platform=managed \
  --allow-unauthenticated \
  --project="$PROJECT_ID" \
  --quiet

FUNCTION_URL=$(gcloud run services describe inquiry-function \
  --region="$REGION" --project="$PROJECT_ID" \
  --format="value(status.url)")

# ── GKE CLUSTER ───────────────────────────────────────────────────────────────
echo "▶ Creating GKE cluster: $GKE_CLUSTER (takes ~5 min)..."
if ! gcloud container clusters describe "$GKE_CLUSTER" --zone="$ZONE" --project="$PROJECT_ID" &>/dev/null; then
  gcloud container clusters create "$GKE_CLUSTER" \
    --zone="$ZONE" \
    --num-nodes=1 \
    --machine-type=e2-small \
    --project="$PROJECT_ID" \
    --quiet
else
  echo "  (cluster already exists, skipping)"
fi

gcloud container clusters get-credentials "$GKE_CLUSTER" \
  --zone="$ZONE" --project="$PROJECT_ID"

# ── KUBERNETES DEPLOYMENT ─────────────────────────────────────────────────────
echo "▶ Deploying to Kubernetes..."
kubectl apply -f k8s/namespace.yaml

# Apply ConfigMap with real GCP values
kubectl create configmap marketplace-config \
  --namespace marketplace \
  --from-literal=JWT_SECRET="$(openssl rand -hex 32)" \
  --from-literal=IMAGE_STORAGE_MODE="gcs" \
  --from-literal=GCS_BUCKET_URL="$BLOB_URL" \
  --from-literal=GCS_BUCKET_NAME="$BLOB_CONTAINER" \
  --from-literal=INQUIRY_SERVERLESS_URL="$FUNCTION_URL" \
  --dry-run=client -o yaml | kubectl apply -f -

# Apply manifests with GCP registry image names
for MANIFEST in k8s/auth.yaml k8s/admin.yaml k8s/product-catalog.yaml \
                k8s/inquiry.yaml k8s/api-gateway.yaml k8s/frontend.yaml; do
  sed \
    -e "s|image: marketplace-frontend:latest|image: ${REGISTRY}/marketplace-frontend:latest|g" \
    -e "s|image: api-gateway:latest|image: ${REGISTRY}/api-gateway:latest|g" \
    -e "s|image: auth-service:latest|image: ${REGISTRY}/auth-service:latest|g" \
    -e "s|image: product-catalog-service:latest|image: ${REGISTRY}/product-catalog-service:latest|g" \
    -e "s|image: inquiry-service:latest|image: ${REGISTRY}/inquiry-service:latest|g" \
    -e "s|image: admin-service:latest|image: ${REGISTRY}/admin-service:latest|g" \
    "$MANIFEST" | kubectl apply -f -
done

# ── WAIT FOR PODS & EXTERNAL IP ───────────────────────────────────────────────
echo "▶ Waiting for pods to be ready..."
kubectl rollout status deployment --namespace marketplace --timeout=180s

echo "▶ Waiting for external IP (may take 1–2 min)..."
APP_URL="pending"
for i in $(seq 1 24); do
  IP=$(kubectl get svc marketplace-frontend --namespace marketplace \
       -o jsonpath='{.status.loadBalancer.ingress[0].ip}' 2>/dev/null || true)
  if [ -n "$IP" ]; then
    APP_URL="http://$IP"
    break
  fi
  sleep 5
done

# ── SUMMARY ───────────────────────────────────────────────────────────────────
echo ""
echo "══════════════════════════════════════════════════════"
echo "  ✓ Deployment complete!"
echo ""
echo "  App URL       :  $APP_URL"
echo "  Cloud Storage :  $BLOB_URL/$BLOB_CONTAINER"
echo "  Function URL  :  $FUNCTION_URL"
echo "  GKE Cluster   :  $GKE_CLUSTER  (project: $PROJECT_ID)"
echo ""
echo "  To delete everything when done:"
echo "  gcloud container clusters delete $GKE_CLUSTER --zone $ZONE --quiet"
echo "  gcloud projects delete $PROJECT_ID"
echo "══════════════════════════════════════════════════════"

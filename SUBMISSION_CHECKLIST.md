# Final Submission Checklist

## Web Application and Software Architecture

| Requirement | Evidence in this project |
| --- | --- |
| HTML5, semantic structure, accessible labelled forms | `proj/*.html` |
| External responsive CSS | `proj/final.css` |
| JavaScript validation and dynamic rendering | `proj/final.js` |
| jQuery interaction | jQuery fade-in in `final.js` |
| Search/filter without reload | `products.html` and `renderCatalogue()` |
| Full listing CRUD + persistence | `sell.html`, `my-listings.html`, localStorage |
| Visitor/member/moderator interface | home role demonstration and `admin.html` |
| Favorites, inquiry, report/moderation flow | `favorites.html`, detail, My Listings, admin |
| Input validation and XSS-safe output | validation functions and `textContent` rendering |
| Architecture and report | `REPORT.md` |

Before submission, capture screenshots of: search/filter, create/edit/delete a
listing, favorites, seller inbox, report/moderation, and a mobile viewport.

## Cloud IT

| Requirement | Evidence in this project | Status |
| --- | --- | --- |
| Full-stack microservice architecture | `services/` and `services/api-gateway/` | ✓ Deployed to GKE |
| REST communication | `/api/*` requests in `proj/final.js` | ✓ nginx → api-gateway |
| Docker containers | Dockerfiles and `docker-compose.yml` | ✓ Built for linux/amd64 |
| Kubernetes orchestration | `k8s/` manifests | ✓ GKE cluster |
| Cloud-hosted website | nginx frontend on GKE LoadBalancer | ✓ GCP |
| Cloud image storage | GCS bucket, `IMAGE_STORAGE_MODE=gcs` in product-catalog service | ✓ GCS |
| Serverless component | `serverless/inquiry-function/` — Cloud Run service | ✓ Cloud Run |

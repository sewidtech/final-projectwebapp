# Marketplace - Technical Report

## 1. Overview and goals

**Chosen scenario: Marketplace** — a campus buy/sell/exchange board.

The Marketplace is a small buy/sell/exchange board for a campus community.
Visitors can browse listings, members can create and manage their own listings,
and moderators can review reports. Its goal is to make local reuse of items such
as textbooks, furniture, bikes, and electronics simple and safe.

## 2. Requirements gathering

### Stakeholders and roles

- Visitor: browses, searches, filters, saves favorites, contacts sellers, and
  reports inappropriate listings.
- Member: has all visitor features and can create, edit, and delete own listings.
- Moderator: reviews reports and can remove or dismiss a reported listing.

### User stories

- As a visitor, I want to search and filter listings so I can find an item.
- As a member, I want to publish and update a listing so I can sell an item.
- As a member, I want my listings to survive a page reload.
- As a moderator, I want to review reports so I can keep the marketplace safe.

### Functional requirements

- Browse, search, and filter listings by keyword and category.
- Create, read, update, and delete member listings.
- Save favorites and persist browser data with localStorage.
- Validate every form and show inline feedback.
- Adapt the visible interface to visitor, member, and moderator roles.
- Allow reports and moderator review/removal.

### Non-functional requirements

- Responsive mobile-first layout, keyboard-accessible forms, clear labels, and
  a consistent visual theme.
- Client-side input validation and XSS-safe DOM rendering.

## 3. Architecture and design

The frontend uses a simple separation of concerns: HTML supplies semantic page
structure, `final.css` contains presentation rules, and `final.js` holds state,
validation, rendering, and event handling. Listings, favorites, reports, and
browser-only accounts are saved in localStorage. Dynamic text is inserted using
`textContent`, never `innerHTML`, to avoid executing user-provided markup.

The primary entity is `Listing`: id, title, price, category, description, and
owner. A report contains productId, reportedAt, and reportedBy. In a real
product, accounts, listings, favorites, and reports would be stored in a secure
database behind authenticated server endpoints instead of localStorage.

For the Cloud IT extension, nginx routes `/api` to an API gateway. The gateway
forwards REST calls to separate authentication, product catalog, inquiry, and
admin microservices. Docker Compose runs all containers locally; Kubernetes
manifests on Google Kubernetes Engine (GKE) describe the cloud deployment.
Product images are stored in Google Cloud Storage and served via public URLs.
The inquiry service calls a serverless Cloud Run service for asynchronous
processing.

## 4. Security considerations

The application checks email format, password length, required listing fields,
numeric price, and inquiry length before processing. User-controlled listing
text is rendered with DOM `textContent`, preventing XSS through HTML injection.
Role switching is a front-end demonstration only; a production application must
also authenticate users and authorize each action on the server because browser
checks and localStorage can be altered by users.

## 5. Implementation

- Semantic HTML5 pages: home, products, detail, sell, my listings, favorites,
  and moderation — seven pages total.
- External CSS (`final.css`) with responsive Flexbox/Grid rules and media
  queries for mobile viewports.
- JavaScript dynamically renders the catalogue and local data; jQuery provides
  a page fade-in effect on every page.
- CRUD: create on Sell an Item; read in Products and My Listings; update through
  the Edit form; delete through the Delete button and moderator removal.
- REST/AJAX-style catalogue, auth, inquiry, stock, and analytics calls reach the
  cloud microservices when deployed. A local fallback keeps the frontend runnable
  directly in a browser without Docker for the Web Application assignment.
- Cloud deployment: six Docker images built for `linux/amd64`, pushed to GCP
  Artifact Registry, deployed to a single-node GKE cluster. Product images
  uploaded to a GCS bucket with public read access. Serverless inquiry handler
  deployed as a Cloud Run service.

## 6. Conclusion and future work

The frontend requirements and Cloud IT architecture are implemented in one
repository. The web application fulfils the Marketplace scenario with full
listing CRUD, three-role access control, validated forms, and XSS-safe rendering.
The Cloud IT layer adds a microservice backend, Docker/Kubernetes orchestration,
GCS image storage, and a Cloud Run serverless component hosted on GCP.

Future work would move all localStorage data to a persistent database, hash
passwords server-side, protect endpoints with proper JWT authorization, and add
image upload from the listing form directly to Cloud Storage.

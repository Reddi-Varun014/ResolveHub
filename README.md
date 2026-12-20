# ResolveHub

ResolveHub is a MERN-stack IT incident and ticket management application. It gives each signed-in user a private workspace to create, find, prioritize, update, and resolve tickets, with a dashboard summarizing their own ticket workload.

## Problem and solution

Incident details are difficult to follow when they are scattered across messages or spreadsheets, and users need a reliable way to see what requires attention. ResolveHub centralizes ticket records, enforces per-user ownership on the server, and provides search, filters, sorting, pagination, and dashboard summaries.

## Implemented functionality

- Account registration, login, logout, and cookie-backed session restoration.
- Private ticket create, list, detail, update, and delete workflows.
- Ticket title and description search, status and priority filters, newest/oldest sorting, and bounded pagination.
- Dashboard total, status and priority counts, distributions, and five most recent tickets.
- URL-backed ticket-list state, validation and error states, refresh and retry behavior.
- Protected routes, owner-scoped API access, unsaved ticket-form change protection, and keyboard-accessible mobile navigation.

Notifications and support resources are placeholders; they are not implemented services.

## Technology stack and installed direct dependency versions

Versions below are the installed direct dependency versions in the current workspace (`npm ls --depth=0`). They are not a promise that a different install will resolve to the same versions; the package lockfiles are authoritative for reproducible installs.

| Area | Packages |
| --- | --- |
| Runtime | Node.js 26.15.1 (tested here; supported project baseline is Node.js 22.12+ or 20.19+), npm 11.21.3 |
| Backend | Express 5.3.0, Mongoose 9.13.6, bcryptjs 3.0.3, jsonwebtoken 9.0.3, cookie-parser 1.4.7, cors 2.8.6, dotenv 18.0.10, express-rate-limit 8.7.6, express-validator 7.3.2, helmet 9.0.0 |
| Backend development/test | Jest 30.5.2, Supertest 7.3.2, Nodemon 3.1.14 |
| Frontend | React 19.3.1, React DOM 19.3.1, React Router DOM 7.18.8, Vite 8.4.4, Tailwind CSS 4.3.5, @tailwindcss/vite 4.3.5, Axios 1.22.0, Lucide React 1.94.0, React Hot Toast 2.6.1 |
| Frontend development/test | Vitest 5.1.2, ESLint 10.17.0, @eslint/js 10.0.1, @vitejs/plugin-react 6.3.1, eslint-plugin-react-hooks 7.1.1, eslint-plugin-react-refresh 0.5.8, globals 17.15.0, Testing Library DOM 10.4.2, Testing Library jest-dom 8.0.0, Testing Library React 16.3.3, Testing Library User Event 14.6.15, jsdom 31.3.0 |

MongoDB Atlas is the configured cloud database. MongoDB data is accessed through Mongoose.

## System architecture

```mermaid
flowchart LR
    Browser["Browser: React 19 + React Router"]
    Client["Axios client: credentials enabled"]
    API["Express 5 API"]
    Middleware["Helmet, CORS, JSON/cookie parsing"]
    Routes["Health, auth, tickets, dashboard routers"]
    Auth["JWT cookie authentication + request validation"]
    Controllers["Auth, ticket, dashboard controllers"]
    Models["Mongoose User and Ticket models"]
    Atlas[("MongoDB Atlas")]

    Browser --> Client --> API --> Middleware --> Routes
    Routes --> Auth --> Controllers --> Models --> Atlas
    Controllers --> API
    API --> Client --> Browser
```

The browser sends JSON requests with credentials enabled. Express validates the configured client origin and applies route middleware; authenticated controllers scope ticket access to the verified user. Mongoose reads and writes the user and ticket collections in Atlas.

## Repository structure

```text
ResolveHub/
├── backend/
│   ├── src/
│   │   ├── config/       # Database connection and validated runtime configuration
│   │   ├── controllers/  # Authentication, ticket, and dashboard handlers
│   │   ├── middleware/   # Authentication, origin, validation, and error handling
│   │   ├── models/       # Mongoose User and Ticket schemas
│   │   ├── routes/       # Health, auth, tickets, and dashboard routers
│   │   └── utils/        # Cookie configuration
│   └── tests/            # Jest and Supertest backend tests
├── frontend/
│   └── src/
│       ├── components/   # Auth, dashboard, layout, and ticket UI
│       ├── context/      # Authentication and application state providers
│       ├── hooks/        # Ticket and dashboard data hooks
│       ├── pages/        # Route pages
│       ├── routes/       # React Router configuration and route guards
│       ├── services/     # API client and endpoint services
│       └── utils/        # Validation, navigation, and query helpers
└── docs/
    ├── architecture.md
    ├── testing.md
    ├── submission-checklist.md
    └── screenshots/
```

## Prerequisites

- Node.js 22.12 or newer (or 20.19 or newer) and npm.
- A MongoDB Atlas cluster, database user, and network access rule allowing the development machine or deployment service to connect.
- Two terminals from the repository root.

## Installation

```powershell
npm --prefix backend ci
npm --prefix frontend ci
```

## Environment configuration

Create `backend/.env` from `backend/.env.example`, then replace every placeholder with values for your own environment. Never commit `.env` files or paste secrets into source control.

```dotenv
PORT=5000
MONGODB_URI=mongodb+srv://<database-user>:<url-encoded-password>@<cluster-host>/<database-name>?retryWrites=true&w=majority
JWT_SECRET=<unique-random-secret-at-least-32-bytes>
CLIENT_URL=http://localhost:5173
NODE_ENV=development
```

`MONGODB_URI`, `JWT_SECRET`, and `CLIENT_URL` are required for server startup. `JWT_SECRET` must be a non-placeholder value of at least 32 UTF-8 bytes. `CLIENT_URL` must be a single HTTP(S) origin (no path, query, or fragment); a trailing slash is normalized away. `PORT` defaults to `5000` if omitted. In production, set `NODE_ENV=production` so the authentication cookie receives the `Secure` attribute.

Create `frontend/.env` from `frontend/.env.example`:

```dotenv
VITE_API_URL=http://localhost:5000/api
```

The frontend uses the local API URL automatically in Vite development mode. `VITE_API_URL` must be configured for a production build; Vite environment values are public client configuration, not secrets.

## MongoDB Atlas setup

1. Create a cluster and a database user with only the permissions the app needs.
2. Configure Atlas Network Access for the intended development or deployment source. Avoid broad public access where possible.
3. Copy the Atlas driver connection string and replace the placeholders with the database username, URL-encoded password, cluster hostname, and database name.
4. Put the URI only in `backend/.env`. Do not add a real URI to README files, screenshots, issue trackers, or commits.
5. Start the backend and confirm its connection in the local server output. `/api/health` is a liveness check only and does not prove that Atlas is reachable.

The app does not automatically seed the database. Use only the intended assessment data in the configured database; do not point development or tests at a production database.

## Run locally

Terminal 1, backend:

```powershell
npm --prefix backend run dev
```

Terminal 2, frontend:

```powershell
npm --prefix frontend run dev
```

The Vite development server prints the frontend URL (normally `http://localhost:5173`). The API listens on port `5000` by default. To run the backend without Nodemon, use `npm --prefix backend start`.

## API reference

All API routes are under `/api`. JSON errors use `{ "status": "error", "message": "..." }`; validation errors may also include `details: [{ "field": "...", "message": "..." }]`. Successful authentication responses contain only the public user `{ id, name, email }`; the JWT is set in an HttpOnly cookie and is not included in JSON.

`Auth required` means a valid `resolvehub_token` cookie is required. State-changing routes additionally require the request `Origin` to match the configured `CLIENT_URL` (normalized to an origin). All route inputs are JSON except list query parameters.

| Method and path | Auth / origin | Request | Success response and status | Other expected statuses |
| --- | --- | --- | --- | --- |
| `GET /api/health` | Public | None | `200 { "application": "ResolveHub API", "status": "ok" }` | `500` for an unexpected server error |
| `POST /api/auth/register` | Public; matching origin required | `{ "name": "...", "email": "...", "password": "..." }` | `201 { "user": { "id": "...", "name": "...", "email": "..." } }`; sets cookie | `400` invalid input, `403` origin mismatch, `409` duplicate email, `429` rate limit |
| `POST /api/auth/login` | Public; matching origin required | `{ "email": "...", "password": "..." }` | `200 { "user": { "id": "...", "name": "...", "email": "..." } }`; sets cookie | `400` invalid input, `401` invalid credentials, `403` origin mismatch, `429` rate limit |
| `POST /api/auth/logout` | No valid session required; matching origin required | No body required | `200 { "message": "Logged out successfully." }`; clears cookie | `403` origin mismatch |
| `GET /api/auth/me` | Required | None | `200 { "user": { "id": "...", "name": "...", "email": "..." } }` | `401` absent, invalid, or expired cookie |
| `GET /api/tickets` | Required | Query parameters described below | `200 { "tickets": [...], "pagination": { "page": 1, "limit": 20, "total": 0, "totalPages": 0 } }` | `400` invalid or unknown query parameter, `401` |
| `POST /api/tickets` | Required; matching origin required | `{ "title": "...", "description": "...", "priority"?: "Low"\|"Medium"\|"High"\|"Critical", "status"?: "Open"\|"In Progress"\|"Resolved"\|"Closed" }` | `201 { "ticket": { ... } }`; owner is assigned by the server | `400` invalid/protected field, `401`, `403` origin mismatch |
| `GET /api/tickets/:id` | Required | Valid MongoDB ObjectId in path | `200 { "ticket": { ... } }` | `400` invalid ID, `401`, `404` nonexistent or not owned |
| `PATCH /api/tickets/:id` | Required; matching origin required | Non-empty object containing only changed `title`, `description`, `priority`, and/or `status` | `200 { "ticket": { ... } }` | `400` invalid ID/body, `401`, `403` origin mismatch, `404` nonexistent or not owned |
| `DELETE /api/tickets/:id` | Required; matching origin required | None | `200 { "message": "Ticket deleted successfully." }` | `400` invalid ID, `401`, `403` origin mismatch, `404` nonexistent or not owned |
| `GET /api/dashboard/stats` | Required | None | `200 { "stats": { "total": 0, "byStatus": { "Open": 0, "In Progress": 0, "Resolved": 0, "Closed": 0 }, "byPriority": { "Low": 0, "Medium": 0, "High": 0, "Critical": 0 } } }` | `401` |

Unexpected server errors return `500` with a generic message; internal details are logged server-side, not returned in the response.

### Ticket list query parameters

All parameters are optional and scalar. Unknown, repeated, and array-style parameters are rejected with `400`.

| Parameter | Meaning | Accepted values and defaults |
| --- | --- | --- |
| `search` | Case-insensitive literal search of title and description | 1–100 trimmed characters; regex metacharacters are escaped |
| `status` | Filter by status | `Open`, `In Progress`, `Resolved`, `Closed` |
| `priority` | Filter by priority | `Low`, `Medium`, `High`, `Critical` |
| `sort` | Created-time order | `newest` (default) or `oldest`; deterministic `_id` tie-break |
| `page` | One-based page | `1` by default; integer 1–10,000 |
| `limit` | Page size | `20` by default; integer 1–100 |

The computed pagination offset is capped at 100,000. List results and counts are both scoped to the authenticated owner.

## Authentication and authorization

Passwords are validated, hashed with bcryptjs (12 rounds), and stored as `passwordHash`; the model excludes that field from normal queries and public responses. Login and registration requests share an in-memory IP-based limit of 10 requests per 15-minute window. A successful login or registration issues a 15-minute JWT in an HttpOnly, SameSite=Lax cookie; the cookie is Secure in production. Protected API requests verify the JWT and load the user record. Mutations check the configured origin. Ticket creation assigns `createdBy` from the authenticated identity; read, update, delete, list, and dashboard operations scope data to that owner. A foreign or missing ticket ID returns the same `404`.

The React app uses an `AuthProvider` and protected/guest-only route guards. Client-side route guards improve navigation but do not replace backend authorization.

## Ticket lifecycle and dashboard

Tickets have a title, description, priority (`Low`, `Medium`, `High`, `Critical`), status (`Open`, `In Progress`, `Resolved`, `Closed`), immutable owner, and timestamps. Create defaults are `Medium` priority and `Open` status. Ticket lists support combined search/filter/sort/page parameters, persisted in the URL. The dashboard loads statistics and the five newest owned tickets independently; each section can show its own error and retry state.

## Security measures

- Helmet response headers; credentialed CORS restricted to the normalized configured frontend origin.
- Validated runtime configuration, including a non-placeholder JWT secret with a 32-byte minimum.
- HttpOnly, SameSite=Lax session cookie with production `Secure` attribute; origin checks on state-changing endpoints.
- Input validation, allow-listed ticket fields and query parameters, bounded search/pagination, and escaped literal search.
- Server-enforced owner scoping, protected-field rejection, password hash exclusion, generic login failure, and non-disclosing `404` for inaccessible tickets.
- Graceful HTTP and database shutdown on `SIGINT`/`SIGTERM`.

These controls do not remove the documented limitations: duplicate registration reveals whether an email is already registered; rate limiting is process-local; and `SameSite=Lax` is not suited to unrelated cross-site frontend/API deployments.

## Automated testing and verified checks

Run from the repository root:

```powershell
npm --prefix backend test
npm --prefix frontend run test
npm --prefix frontend run lint
npm --prefix frontend run build
```

Verified in this workspace on 2026-12-20: backend **75 tests / 9 suites passed**; frontend **135 tests / 14 suites passed**; **210 tests / 23 suites total**. Frontend lint and production build passed. Automated test details and limitations are in [docs/testing.md](docs/testing.md).

Dependency audit commands and the observed results are documented in [docs/testing.md](docs/testing.md): the frontend audit reported zero vulnerabilities; the backend audit reported 19 moderate findings in transitive dependencies and returned a nonzero exit code. No dependency changes were made to address them.

## Screenshots

Selected interface captures (relative paths):

![ResolveHub desktop dashboard](docs/screenshots/dashboard-ui-desktop.png)

![ResolveHub mobile ticket list](docs/screenshots/ticket-ui-mobile-list.png)

The categorized screenshot index notes captures that may contain account or database information: [docs/screenshots/README.md](docs/screenshots/README.md).

## Deployment considerations

- Provide secrets through the deployment platform’s secret manager; never bake them into frontend assets or source control.
- Set backend `MONGODB_URI`, strong `JWT_SECRET`, exact frontend `CLIENT_URL`, `NODE_ENV=production`, and an appropriate `PORT`.
- Build the frontend with its public `VITE_API_URL` pointing at the deployed API. Configure TLS, DNS, frontend hosting, and API hosting separately.
- The frontend and API should be deployed on the same site for the current SameSite=Lax cookie policy. Cross-site hosting requires a deliberate cookie and CSRF design change; it is not configured here.
- Restrict Atlas network access and database privileges. Use a readiness check that verifies database connectivity in operations; `/api/health` only reports application liveness.
- Set an appropriate proxy trust policy before relying on client IP rate limits behind reverse proxies. The current rate limiter is in-memory and resets on process restart.
- The project has not been deployed or production-verified. Review the backend audit findings and complete manual integration checks before release.

## Known limitations and future improvements

- Duplicate-registration responses (`409`) reveal whether an email address is registered (account enumeration).
- `/api/health` is a liveness endpoint and does not check MongoDB readiness.
- Authentication rate limits use process-local memory, so limits are not shared across instances and reset when a process restarts.
- SameSite=Lax cookies limit cross-site frontend/API deployment; no cross-site cookie configuration is supplied.
- Notifications are disabled; the support area is a non-functional placeholder.
- Automated API tests mock model/database operations. They do not prove live MongoDB/Atlas integration; the app has not been manually integration-tested as part of this phase.
- There is no token refresh or server-side JWT revocation mechanism; logout clears the browser cookie, while an already copied token remains valid until expiry.
- Pagination is offset-based with a maximum offset rather than cursor-based.
- Backend dependency audit currently reports 19 moderate transitive vulnerability findings; see the verified audit section in [docs/testing.md](docs/testing.md).
- No deployment has been completed or verified. The original Frigga Cloud assessment specification was not present in the repository, so compliance with every assessment requirement cannot be confirmed.

Future work could include a database readiness endpoint, shared rate limiting, a reviewed cross-site cookie/CSRF strategy if required, live database integration tests, token revocation/refresh design, implemented notification and support workflows, and remediation of audit findings through a reviewed dependency update.

## Further documentation

- [Architecture](docs/architecture.md)
- [Testing and verification](docs/testing.md)
- [Submission checklist](docs/submission-checklist.md)
- [Screenshot index](docs/screenshots/README.md)

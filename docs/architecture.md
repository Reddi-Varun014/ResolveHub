# ResolveHub architecture

This document describes the current implementation in `backend/src` and `frontend/src`, not a planned design. MongoDB Atlas stores users and tickets; API-level integration tests currently mock model operations rather than connecting to Atlas.

## 1. Overall system architecture

```mermaid
flowchart LR
    User["User"]
    subgraph Browser["Browser"]
        React["React 19 UI"]
        Router["React Router 7"]
        Axios["Axios client<br/>withCredentials: true"]
        React --> Router
        React --> Axios
    end
    subgraph Server["Node.js / Express API"]
        Startup["Runtime configuration validation"]
        Express["Express application"]
        Middleware["Helmet, exact-origin CORS,<br/>JSON and cookie parsing"]
        Routers["Health, auth, tickets,<br/>dashboard routers"]
        Gates["JWT authentication,<br/>origin and input validation"]
        Controllers["Authentication, ticket,<br/>dashboard controllers"]
        Models["Mongoose User and Ticket models"]
        Startup --> Express --> Middleware --> Routers --> Gates --> Controllers --> Models
    end
    Atlas[("MongoDB Atlas")]

    User --> React
    Axios -->|"HTTPS/HTTP JSON; cookie credentials"| Express
    Express -->|"JSON; Set-Cookie where applicable"| Axios
    Models --> Atlas
    Atlas --> Models
```

`backend/src/app.js` composes middleware and routers. `backend/src/server.js` validates startup configuration, connects to MongoDB before listening, and registers signal-driven graceful shutdown. The frontend API client enables cookies and uses the configured API base URL.

## 2. Authentication and JWT cookie flow

```mermaid
sequenceDiagram
    actor User
    participant UI as React forms / AuthProvider
    participant API as Express API
    participant Limiter as In-memory auth limiter
    participant Origin as Origin and validation middleware
    participant Auth as Auth controller
    participant Hash as bcryptjs
    participant DB as MongoDB / User model
    participant Cookie as HttpOnly JWT cookie
    participant Guard as JWT authentication middleware

    User->>UI: Submit registration or login
    UI->>API: POST /api/auth/register or /api/auth/login
    API->>Limiter: Count request by client IP
    Note over Limiter: 10 requests / 15-minute window; process-local memory
    Limiter->>Origin: Continue within limit
    Origin->>Origin: Match request Origin to normalized CLIENT_URL
    Origin->>Auth: Validate fields and dispatch
    Auth->>DB: Find user by normalized email
    alt Registration
        Auth->>Hash: Hash password (12 rounds)
        Hash-->>Auth: passwordHash
        Auth->>DB: Create user with hash
    else Login
        Auth->>DB: Read user and explicitly select passwordHash
        DB-->>Auth: User record
        Auth->>Hash: Compare submitted password to stored hash
    end
    Auth->>Cookie: Sign 15-minute JWT with user ID as subject
    Note over Cookie: HttpOnly; SameSite=Lax; Secure in production
    Cookie-->>UI: Set-Cookie plus public {id, name, email}
    UI->>API: GET /api/auth/me with cookie credentials
    API->>Guard: Verify JWT and load current user
    Guard-->>UI: Public user, or 401
    User->>UI: Sign out
    UI->>API: POST /api/auth/logout (matching Origin)
    API-->>UI: Clear cookie; 200 confirmation
```

Registration and login are public but rate-limited and origin-checked. Logout does not require an authenticated request; it does require the configured origin. `/api/auth/me` and application data routes require a valid cookie. The cookie has a 15-minute lifetime. Logout clears the browser cookie but does not revoke a previously copied JWT server-side.

## 3. Ticket CRUD and owner-scoped authorization

```mermaid
flowchart TD
    Client["React ticket page / service"]
    Request["Ticket API request"]
    Authenticate["authenticate: verify JWT and load user"]
    Valid{"Valid route, query,<br/>and/or request body?"}
    Error400["400 validation error"]
    Mutation{"State-changing request?"}
    SameOrigin["requireSameOrigin"]
    Controller["Ticket controller"]
    Owner["Scope every query by authenticated user ID"]
    Owned{"ID lookup returns<br/>a ticket for this owner?"}
    Error404["404 Ticket not found"]
    Model["Mongoose Ticket model"]
    Database[("tickets collection")]
    Response["JSON response"]

    Client --> Request --> Authenticate
    Authenticate -->|No valid session| Error401["401 authentication required"]
    Authenticate -->|Authenticated| Valid
    Valid -->|No| Error400
    Valid -->|Yes| Mutation
    Mutation -->|Yes| SameOrigin
    Mutation -->|No: list or detail read| Controller
    SameOrigin -->|Origin mismatch| Error403["403 origin not allowed"]
    SameOrigin -->|Allowed| Controller
    Controller --> Owner --> Owned
    Owned -->|Single-ticket read, update, delete: no match| Error404
    Owned -->|Create or list; or owned ID match| Model
    Model --> Database
    Database --> Model --> Response --> Client
```

The authenticated user, not client-supplied data, determines `createdBy`. Ticket list retrieval and its count query use the same owner-scoped filter. Detail, update, and delete queries combine the ticket ID with the owner ID, returning the same `404` for inaccessible and nonexistent tickets. The API allow-lists writable fields, validates ObjectIds and enums, rejects unknown request/query fields, and escapes search input before constructing a regex.

## 4. Database schema and relationships

```mermaid
erDiagram
    USER ||--o{ TICKET : owns

    USER {
        ObjectId _id PK
        string name
        string email UK
        string passwordHash "select false"
        datetime createdAt
        datetime updatedAt
    }

    TICKET {
        ObjectId _id PK
        string title
        string description
        string priority
        string status
        ObjectId createdBy FK "immutable User reference"
        datetime createdAt
        datetime updatedAt
    }
```

The User schema normalizes email to lowercase and trims it; email is unique. The password hash is required but excluded from default Mongoose selection. The Ticket schema requires an immutable `createdBy` reference, timestamps, bounded title and description, enum priority/status, and defaults of `Medium` and `Open`. Tickets have a compound `{ createdBy, createdAt, _id }` index for owner-scoped, deterministic date ordering. Mongoose maps these models to MongoDB collections.

## 5. Dashboard data flow

```mermaid
sequenceDiagram
    participant Page as DashboardPage / useDashboardData
    participant API as Express API
    participant Stats as Dashboard controller
    participant Tickets as Ticket controller
    participant DB as MongoDB
    participant View as Dashboard cards, charts, recent list

    Page->>API: GET /api/dashboard/stats (cookie)
    Page->>API: GET /api/tickets?sort=newest&page=1&limit=5 (cookie)
    par Independent owner-scoped reads
        API->>Stats: Authenticate and aggregate
        Stats->>DB: Match createdBy; group total/status/priority counts
        DB-->>Stats: Counts or no matching records
        Stats-->>Page: { stats: { total, byStatus, byPriority } }
    and
        API->>Tickets: Authenticate and list
        Tickets->>DB: Owner-scoped sort and limit
        DB-->>Tickets: Five newest tickets and pagination total
        Tickets-->>Page: { tickets, pagination }
    end
    Page->>View: Render each result independently
    Page->>API: Retry failed section or refresh both
```

Statistics and recent tickets are loaded independently; one section can still render if the other fails. The dashboard renders total, status and priority counts/distributions, empty states, refresh/retry feedback, and up to five recent owned tickets. Statistics are computed by an owner-filtered MongoDB aggregation.

## 6. Frontend routes and protection

```mermaid
flowchart TD
    Browser["BrowserRouter: createBrowserRouter"]
    AuthProvider["AuthProvider: check /api/auth/me"]
    Guest["GuestOnlyRoute"]
    AuthLayout["AuthLayout"]
    Login["/login"]
    Register["/register"]
    Protected["ProtectedRoute"]
    AppLayout["AppLayout"]
    Root["/ redirects to /dashboard"]
    Dashboard["/dashboard"]
    Tickets["/tickets"]
    New["/tickets/new"]
    Detail["/tickets/:id"]
    Edit["/tickets/:id/edit"]
    NotFound["* NotFoundPage inside AppLayout"]

    Browser --> AuthProvider
    AuthProvider --> Guest --> AuthLayout
    AuthLayout --> Login
    AuthLayout --> Register
    AuthProvider --> Protected --> AppLayout
    AppLayout --> Root
    AppLayout --> Dashboard
    AppLayout --> Tickets
    AppLayout --> New
    AppLayout --> Detail
    AppLayout --> Edit
    AuthProvider --> NotFound
    Guest -->|Authenticated user| Protected
    Protected -->|Guest| Login
```

React Router's data-router configuration is defined in `frontend/src/routes/appRouteConfig.jsx` and mounted through `RouterProvider`. The `AuthProvider` restores the session before route guards decide whether to render or redirect. The root route redirects to the protected dashboard; guest-only routes cover login and registration. Server-side checks remain authoritative.

The responsive mobile navigation is a modal drawer: it has an accessible label, inert/hidden closed content, initial and restored focus, Tab focus containment, Escape and backdrop dismissal, and closes after navigation or a desktop viewport change. Dirty ticket forms use React Router's navigation blocker and a `beforeunload` handler; users are asked before discarding in-app, browser Back/Forward, or tab-close changes.

## 7. Runtime configuration and lifecycle

- Startup requires `MONGODB_URI` and `CLIENT_URL`; the JWT secret must be non-placeholder and at least 32 UTF-8 bytes.
- `CLIENT_URL` accepts only an absolute HTTP(S) origin. It is trimmed and normalized (including removal of an optional trailing slash); path, credentials, query, and fragment are rejected. CORS allows credentials for that configured origin.
- The backend validates configuration and connects to MongoDB before binding the HTTP server. The frontend requires `VITE_API_URL` outside Vite development mode.
- `SIGINT` and `SIGTERM` share an idempotent graceful-shutdown handler. It closes the HTTP server before MongoDB, has a 10-second overall deadline, attempts a bounded forced database close on timeout, and sets a failing exit status after failure.
- `/api/health` returns `{ application: "ResolveHub API", status: "ok" }` without checking the database. It indicates process/API liveness, not readiness.

## 8. Security and operational boundaries

Helmet is applied globally. Cookie authentication is HttpOnly and SameSite=Lax, with `Secure` enabled in production. Mutating routes require an exact configured Origin. Authentication rate limiting is process-local (10 register/login requests per IP per 15 minutes). Passwords are bcrypt-hashed with 12 rounds and are never included in public responses. Cross-site deployments, shared rate limiting, database readiness checks, and actual database-backed automated integration tests are not currently implemented.

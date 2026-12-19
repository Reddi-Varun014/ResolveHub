# ResolveHub architecture

These diagrams describe the planned ResolveHub application using the finalized MERN stack. The `frontend` and `backend` labels preserve the repository's existing folder names; component paths are architectural guidance, not a claim that those source files already exist.

## 1. Full-stack system architecture

```mermaid
flowchart LR
    User["User"]

    subgraph Frontend["frontend: React.js and Vite"]
        UI["Pages and components"]
        APIClient["REST API client"]
        UI --> APIClient
    end

    subgraph Backend["backend: Node.js and Express.js"]
        Express["Express application"]
        Routes["Express API routes"]
        PublicRoutes["Public auth routes: register and login"]
        ProtectedRoutes["Protected API routes"]
        AuthMW["JWT authentication middleware"]
        Validation["Input validation middleware"]
        Controllers["Controllers"]
        AuthService["Authentication service"]
        TicketController["Ticket and dashboard controllers"]
        Bcrypt["bcryptjs"]
        JWT["JWT signing and verification"]
        UserModel["Mongoose User model"]
        TicketModel["Mongoose Ticket model"]
        Express --> Routes
        Routes --> PublicRoutes
        Routes --> ProtectedRoutes
        PublicRoutes --> Validation
        ProtectedRoutes --> AuthMW
        AuthMW --> Validation
        Validation --> Controllers
        Controllers --> AuthService
        Controllers --> TicketController
        AuthService --> Bcrypt
        AuthService --> JWT
        AuthService --> UserModel
        AuthMW --> JWT
        TicketController --> UserModel
        TicketController --> TicketModel
    end

    subgraph Atlas["MongoDB Atlas"]
        Users["users collection"]
        Tickets["tickets collection"]
    end

    User --> UI
    APIClient -->|REST request with cookie| Express
    Express -->|JSON response with cookie| APIClient
    UserModel --> Users
    TicketModel --> Tickets
```

React renders the user interface and calls the Express REST API. Public registration and login routes pass through validation but bypass JWT authentication middleware; protected API routes pass through both authentication and validation before reaching controllers. Controllers use Mongoose models for MongoDB Atlas collections. bcryptjs hashes and compares passwords, and the JWT is carried in an HttpOnly cookie.

## 2. Database entity relationship

```mermaid
erDiagram
    USER ||--o{ TICKET : creates

    USER {
        ObjectId _id PK
        string name
        string email UK
        string passwordHash
        datetime createdAt
        datetime updatedAt
    }

    TICKET {
        ObjectId _id PK
        string title
        string description
        string priority
        string status
        ObjectId createdBy FK
        datetime createdAt
        datetime updatedAt
    }
```

Each user can create multiple tickets, and each ticket has one `createdBy` reference to its owner. Store the bcryptjs hash in `passwordHash`, never the submitted password. Ticket priority is `Low`, `Medium`, `High`, or `Critical`; status is `Open`, `In Progress`, `Resolved`, or `Closed`. These entities map to the MongoDB `users` and `tickets` collections.

## 3. User authentication sequence

```mermaid
sequenceDiagram
    participant User
    participant UI as React frontend
    participant API as Express API
    participant PublicRoutes as Public auth routes
    participant Validation as Validation middleware
    participant Controller as Auth controller
    participant Bcrypt as bcryptjs
    participant UserModel as Mongoose User model
    participant DB as MongoDB Atlas
    participant JWT as JWT service
    participant AuthMW as JWT authentication middleware

    User->>UI: Submit email and password
    UI->>API: POST /api/auth/register or POST /api/auth/login
    API->>PublicRoutes: Dispatch public auth request
    Note over API,PublicRoutes: Registration and login do not pass through authentication middleware
    PublicRoutes->>Validation: Validate fields
    Validation->>Controller: Forward valid request
    Controller->>UserModel: Find user by normalized email
    UserModel->>DB: Query users collection
    DB-->>UserModel: User record or no match
    UserModel-->>Controller: Query result

    alt Registration
        Controller->>Bcrypt: Hash password
        Bcrypt-->>Controller: passwordHash
        Controller->>UserModel: Create user with passwordHash
        UserModel->>DB: Insert user
        DB-->>UserModel: Created user
        UserModel-->>Controller: Created user
    else Login with existing user
        Controller->>Bcrypt: Compare password with passwordHash
        Bcrypt-->>Controller: Match or mismatch
    end

    alt Credentials accepted
        Controller->>JWT: Sign token for user
        JWT-->>Controller: Signed JWT
        Controller-->>API: Set HttpOnly and SameSite cookie
        Note over API: Set Secure in HTTPS production environments
        API-->>UI: Success response and Set-Cookie
        UI-->>User: Show authenticated application
    else Invalid input, duplicate email, or invalid credentials
        Controller-->>API: Return error without token
        API-->>UI: Validation or authentication error
        UI-->>User: Show error
    end

    User->>UI: Open a protected ticket page
    UI->>API: Request protected API with cookie
    API->>AuthMW: Run middleware for protected route
    AuthMW->>JWT: Verify cookie token
    JWT-->>AuthMW: Token valid or invalid
    AuthMW-->>API: Continue with authenticated user or reject
    API-->>UI: Protected response or 401
```

Registration and login are public routes: they validate input without requiring an existing JWT. Successful authentication sets a JWT in an HttpOnly, SameSite cookie. The `Secure` cookie attribute is required in HTTPS production environments; local HTTP development may omit it. Protected routes verify the cookie's JWT before continuing.

## 4. Ticket management workflow

```mermaid
flowchart TD
    Start["User opens ticket area"]
    Request["Frontend sends REST request with cookie"]
    Auth["Authentication middleware verifies JWT"]
    AuthOK{"Authenticated?"}
    Reject401["Return 401 authentication error"]
    Validate["Validate route ID, query, or request body"]
    Valid{"Input valid?"}
    Reject400["Return 400 validation error"]
    Action{"Requested operation"}
    List["GET /api/tickets: search and filter"]
    Create["POST /api/tickets"]
    Read["GET /api/tickets/:id"]
    Edit["PATCH /api/tickets/:id"]
    Delete["DELETE /api/tickets/:id"]
    Stats["GET /api/dashboard/stats"]
    Controller["Ticket or dashboard controller"]
    Scope["Apply authenticated user as owner scope"]
    Specific{"Single-ticket lookup or mutation?"}
    Found{"Ticket belongs to user?"}
    Reject404["Return 404 not found"]
    Model["Mongoose Ticket model"]
    DB["MongoDB Atlas tickets collection"]
    Response["Return result or success response"]
    Render["Frontend updates list, details, or dashboard"]
    Done["Workflow complete"]

    Start --> Request --> Auth --> AuthOK
    AuthOK -->|No| Reject401 --> Done
    AuthOK -->|Yes| Validate --> Valid
    Valid -->|No| Reject400 --> Done
    Valid -->|Yes| Action
    Action -->|List| List --> Controller
    Action -->|Create| Create --> Controller
    Action -->|Read| Read --> Controller
    Action -->|Edit| Edit --> Controller
    Action -->|Delete| Delete --> Controller
    Action -->|Statistics| Stats --> Controller
    Controller --> Scope --> Specific
    Specific -->|Yes| Found
    Found -->|No| Reject404 --> Done
    Found -->|Yes| Model
    Specific -->|No| Model
    Model --> DB
    DB --> Model
    Model --> Response --> Render --> Done
```

The backend authenticates and validates each request before the controller accesses ticket data. Every operation applies the authenticated user as the owner scope; reads, edits, and deletes by ticket ID additionally check that the ticket belongs to that user. Ticket creation assigns the current user as owner. The Mongoose model reads and writes MongoDB Atlas, while list and dashboard requests return user-scoped results with applicable search, filters, and statistics.

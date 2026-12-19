# ResolveHub architecture

These diagrams describe the planned ResolveHub application using the finalized MERN stack. The `frontend` and `backend` labels preserve the repository's existing folder names; component paths are architectural guidance, not a claim that those source files already exist.

## 1. Full-stack system architecture

```mermaid
flowchart LR
    User[User]

    subgraph Frontend["frontend - React.js and Vite"]
        UI[Pages and components]
        APIClient[REST API client]
        UI --> APIClient
    end

    subgraph Backend["backend - Node.js and Express.js"]
        Express[Express application]
        Routes[REST API routes]
        AuthMW[Authentication middleware]
        Validation[Input validation middleware]
        Controllers[Controllers]
        AuthService[Authentication logic]
        TicketController[Ticket and dashboard logic]
        UserModel[Mongoose User model]
        TicketModel[Mongoose Ticket model]
        Express --> Routes
        Routes --> AuthMW
        AuthMW --> Validation
        Validation --> Controllers
        Controllers --> AuthService
        Controllers --> TicketController
        AuthService --> UserModel
        TicketController --> UserModel
        TicketController --> TicketModel
    end

    subgraph Atlas["MongoDB Atlas"]
        Users[(users collection)]
        Tickets[(tickets collection)]
    end

    User --> UI
    APIClient <-->|HTTPS REST JSON and HttpOnly JWT cookie| Express
    AuthService -->|bcryptjs password hash and compare| UserModel
    UserModel --> Users
    TicketModel --> Tickets
```

React renders the user interface and calls the Express REST API. Backend routes pass requests through authentication and validation middleware before controllers handle them. Controllers use Mongoose models to read and write the MongoDB Atlas collections; authentication uses bcryptjs for password hashing and comparison, and the API uses an HttpOnly cookie to carry the JWT.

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

Each user can create multiple tickets, and each ticket has one `createdBy` reference to its owner. Store the bcryptjs hash in `passwordHash`, never the submitted password. Ticket priority is `Low`, `Medium`, `High`, or `Critical`; status is `Open`, `In Progress`, `Resolved`, or `Closed`.

## 3. User authentication sequence

```mermaid
sequenceDiagram
    actor User
    participant UI as React frontend
    participant API as Express REST API
    participant Routes as Auth routes and validation
    participant Controller as Auth controller
    participant Bcrypt as bcryptjs
    participant JWT as JWT service
    participant UserModel as Mongoose User model
    participant DB as MongoDB Atlas users collection

    User->>UI: Submit email and password
    UI->>API: POST /api/auth/register or /api/auth/login
    API->>Routes: Route request
    Routes->>Routes: Validate fields
    Routes->>Controller: Forward valid request
    Controller->>UserModel: Find user by normalized email
    UserModel->>DB: Query users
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
        Controller-->>API: Set HttpOnly, Secure, SameSite cookie
        API-->>UI: Success response and Set-Cookie
        UI-->>User: Show authenticated application
    else Invalid input, duplicate email, or invalid credentials
        Controller-->>API: Error response without token
        API-->>UI: Validation or authentication error
        UI-->>User: Show error
    end

    Note over UI,API: Later requests include the cookie; auth middleware verifies the JWT before protected routes continue.
```

Registration validates input and stores only a bcryptjs password hash. Login compares the submitted password with that hash. When credentials are accepted, the API signs a JWT and sets it in an HttpOnly cookie; subsequent protected requests carry that cookie for backend authentication.

## 4. Ticket management workflow

```mermaid
flowchart TD
    Start([User opens ticket area])
    Request[Frontend sends REST request with cookie]
    Auth[Authentication middleware verifies JWT]
    AuthOK{Authenticated?}
    Reject401[Return 401 authentication error]
    Validate[Validate route ID, query, or request body]
    Valid{Input valid?}
    Reject400[Return 400 validation error]
    Action{Requested operation}
    List[GET /api/tickets: search and filter]
    Create[POST /api/tickets]
    Read[GET /api/tickets/:id]
    Edit[PATCH /api/tickets/:id]
    Delete[DELETE /api/tickets/:id]
    Stats[GET /api/dashboard/stats]
    Controller[Ticket or dashboard controller]
    NeedsOwnerCheck{Read, edit, or delete by ticket ID?}
    Scope[Read, edit, or delete: query by ticket ID and authenticated owner]
    Found{Owned ticket found?}
    Reject404[Return 404 not found]
    Model[Mongoose Ticket model]
    DB[(MongoDB Atlas tickets collection)]
    Response[Return result or success response]
    Render[Frontend updates list, details, or dashboard]
    End([Workflow complete])

    Start --> Request --> Auth --> AuthOK
    AuthOK -- No --> Reject401 --> End
    AuthOK -- Yes --> Validate --> Valid
    Valid -- No --> Reject400 --> End
    Valid -- Yes --> Action
    Action -->|List| List --> Controller
    Action -->|Create| Create --> Controller
    Action -->|Read| Read --> Controller
    Action -->|Edit| Edit --> Controller
    Action -->|Delete| Delete --> Controller
    Action -->|Statistics| Stats --> Controller
    Controller --> NeedsOwnerCheck
    NeedsOwnerCheck -- Yes --> Scope
    Scope --> Found
    Found -- No --> Reject404 --> End
    Found -- Yes --> Model
    NeedsOwnerCheck -->|No: list, create with current user as owner, or statistics| Model
    Model --> DB
    DB --> Model
    Model --> Response --> Render --> End
```

The backend authenticates and validates each request before the controller accesses ticket data. Reads and mutations are scoped to the authenticated user so one user cannot access another user's ticket. The controller uses the Mongoose model to query, create, update, or delete records; list and dashboard requests return user-scoped results, including applicable search, filters, and statistics.

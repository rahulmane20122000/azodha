# System Architecture

## Overview
This document describes the architecture of the Task Management System with Todoist Integration.

## High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                         Client Layer                            │
│                    (Frontend/API Client)                        │
└────────────────────────────┬────────────────────────────────────┘
                             │ HTTP/REST
                             │
┌────────────────────────────▼────────────────────────────────────┐
│                      Express.js Server                          │
│  ┌──────────────────────────────────────────────────────────┐  │
│  │                    Routes Layer                          │  │
│  │  /auth  /projects  /tasks  /sync                         │  │
│  └─────────────────────────┬────────────────────────────────┘  │
│                             │                                   │
│  ┌─────────────────────────▼────────────────────────────────┐  │
│  │                 Middleware Layer                         │  │
│  │  • Authentication (JWT)                                  │  │
│  │  • Error Handling                                        │  │
│  │  • CORS                                                  │  │
│  └─────────────────────────┬────────────────────────────────┘  │
│                             │                                   │
│  ┌─────────────────────────▼────────────────────────────────┐  │
│  │              Controllers Layer (Classes)                 │  │
│  │  • AuthController                                        │  │
│  │  • ProjectController                                     │  │
│  │  • TaskController                                        │  │
│  │  • SyncController                                        │  │
│  └─────────────────────────┬────────────────────────────────┘  │
│                             │                                   │
│  ┌─────────────────────────▼────────────────────────────────┐  │
│  │               Services Layer (Classes)                   │  │
│  │  • AuthService                                           │  │
│  │  • ProjectService ←──────┐                               │  │
│  │  • TaskService ←─────────┼─→ SyncService                 │  │
│  │  • TodoistClient ←───────┘                               │  │
│  └──────────────┬─────────────────────────┬─────────────────┘  │
│                 │                         │                    │
└─────────────────┼─────────────────────────┼────────────────────┘
                  │                         │
         ┌────────▼──────────┐     ┌────────▼──────────┐
         │   PostgreSQL      │     │  Todoist API      │
         │   (via Prisma)    │     │  (REST v2)        │
         └───────────────────┘     └───────────────────┘
```

## Component Details

### 1. Routes Layer
**Responsibility**: Define API endpoints and HTTP methods

- `auth.routes.ts`: Authentication endpoints
- `project.routes.ts`: Project CRUD endpoints
- `task.routes.ts`: Task CRUD endpoints
- `sync.routes.ts`: Synchronization endpoints

### 2. Middleware Layer
**Responsibility**: Request processing and validation

- **Authentication**: Validates JWT tokens, attaches user to request
- **Error Handler**: Catches and formats errors
- **CORS**: Handles cross-origin requests
- **Body Parser**: Parses JSON payloads

### 3. Controllers Layer (Class-based)
**Responsibility**: Handle HTTP requests/responses

```typescript
class ProjectController {
  - createProject()
  - getProjects()
  - getProjectById()
  - updateProject()
  - deleteProject()
  - bulkSyncProjects()
}
```

Each controller:
- Validates input
- Calls appropriate service methods
- Formats responses
- Handles errors

### 4. Services Layer (Business Logic)
**Responsibility**: Core business logic and external integrations

#### AuthService
- User registration/login
- Password hashing
- JWT token generation
- Todoist connection management

#### ProjectService
- Project CRUD operations
- Triggers sync after create/update
- Handles project deletion with cascade

#### TaskService
- Task CRUD operations
- Project validation
- Triggers sync after create/update
- Handles task deletion

#### SyncService (Core Sync Engine)
- Bi-directional synchronization
- Conflict detection
- Conflict resolution
- Retry mechanism
- Sync logging

#### TodoistClient
- Wrapper for Todoist REST API
- Project API methods
- Task API methods
- Error handling for API calls

### 5. Data Layer

#### Prisma ORM
- Type-safe database queries
- Migration management
- Schema definition

#### PostgreSQL Database
- User data
- Projects and Tasks
- Sync logs
- Relationships and constraints

## Data Flow

### Creating a Task

```
1. Client → POST /api/tasks
   ↓
2. Route → authenticate middleware
   ↓
3. Controller validates input
   ↓
4. TaskService.createTask()
   ↓
5. Save to DB (status: PENDING)
   ↓
6. SyncService.syncTaskToTodoist()
   ↓
7. Check if user has Todoist connected
   ↓
8. TodoistClient.createTask()
   ↓
9. Update DB with Todoist ID (status: SYNCED)
   ↓
10. Log sync operation
   ↓
11. Return response to client
```

### Conflict Detection & Resolution

```
1. Client → POST /api/sync/detect-conflicts
   ↓
2. SyncService.detectAndResolveConflicts()
   ↓
3. For each synced task:
   ├─→ Fetch from Todoist API
   ├─→ Compare timestamps:
   │   • localUpdatedAt
   │   • externalUpdatedAt
   │   • lastSyncedAt
   ├─→ If both modified after sync:
   │   └─→ Mark as CONFLICT
   ├─→ If only external modified:
   │   └─→ Pull changes
   └─→ If only local modified:
       └─→ Push changes
   ↓
4. Return conflicts to client
   ↓
5. Client chooses resolution (local/external)
   ↓
6. POST /api/sync/resolve-conflict
   ↓
7. SyncService.resolveConflict()
   ↓
8. Apply chosen version
```

## Database Schema

```
┌─────────────────────┐
│       Users         │
├─────────────────────┤
│ id (PK)             │
│ email (unique)      │
│ password            │
│ name                │
│ todoistToken        │
│ todoistUserId       │
│ isConnected         │
│ createdAt           │
│ updatedAt           │
└──────────┬──────────┘
           │
           │ 1:N
           │
┌──────────▼──────────┐
│      Projects       │
├─────────────────────┤
│ id (PK)             │
│ userId (FK)         │
│ name                │
│ color               │
│ todoistId (unique)  │
│ syncStatus          │
│ lastSyncedAt        │
│ createdAt           │
│ updatedAt           │
└──────────┬──────────┘
           │
           │ 1:N
           │
┌──────────▼──────────┐      ┌─────────────────────┐
│       Tasks         │      │      SyncLogs       │
├─────────────────────┤      ├─────────────────────┤
│ id (PK)             │      │ id (PK)             │
│ userId (FK)         │◄─────┤ userId (FK)         │
│ projectId (FK)      │      │ entityType          │
│ title               │      │ entityId            │
│ description         │      │ operation           │
│ isCompleted         │      │ status              │
│ todoistId (unique)  │      │ errorMessage        │
│ syncStatus          │      │ retryCount          │
│ lastSyncedAt        │      │ createdAt           │
│ localUpdatedAt      │      └─────────────────────┘
│ externalUpdatedAt   │
│ createdAt           │
│ updatedAt           │
└─────────────────────┘
```

## Sync Status States

```
PENDING  ──┬──> SYNCED ──┐
           │              │
           └──> FAILED ───┤
                          │
                          ├──> (retry) ──> SYNCED
                          │
                          └──> CONFLICT ──> (resolved) ──> SYNCED
```

## Security Architecture

### Authentication Flow
```
1. User signup/login
   ↓
2. Password hashed with bcrypt (10 rounds)
   ↓
3. JWT token generated
   ↓
4. Token sent to client
   ↓
5. Client includes token in Authorization header
   ↓
6. Server validates token on each request
   ↓
7. User info attached to request object
```

### Authorization
- All API routes (except auth) require valid JWT
- User can only access their own data
- Prisma queries filtered by userId

## Error Handling

```
Error occurs
   ↓
Custom Error Class (AppError)
   ↓
Error Handler Middleware
   ↓
Response with:
   • success: false
   • message: error description
   • statusCode: HTTP status
```

## Scalability Considerations

### Current Design
- Single server instance
- Direct database connection
- Synchronous sync operations

### Future Enhancements
1. **Queue System**: Use Bull/RabbitMQ for async sync
2. **Caching**: Redis for frequently accessed data
3. **Rate Limiting**: Prevent API abuse
4. **Database Pooling**: Better connection management
5. **Webhooks**: Real-time sync using Todoist webhooks
6. **Background Jobs**: Scheduled sync with node-cron
7. **Horizontal Scaling**: Multiple server instances
8. **Load Balancing**: Nginx/HAProxy

## Technology Stack Rationale

| Technology | Reason |
|------------|--------|
| TypeScript | Type safety, better DX |
| Express.js | Lightweight, flexible |
| Prisma ORM | Type-safe queries, migrations |
| PostgreSQL | ACID compliance, relationships |
| JWT | Stateless authentication |
| bcrypt | Secure password hashing |
| Axios | Clean HTTP client |

## Design Patterns Used

1. **Class-based Controllers**: OOP approach for organization
2. **Service Layer**: Separation of concerns
3. **Repository Pattern**: Prisma acts as repository
4. **Middleware Pattern**: Request processing pipeline
5. **Error Handler Wrapper**: DRY error handling
6. **Factory Pattern**: TodoistClient instantiation
7. **Strategy Pattern**: Conflict resolution strategies

## API Design Principles

1. **RESTful**: Standard HTTP methods
2. **Resource-oriented**: /projects, /tasks
3. **Consistent responses**: { success, message, data }
4. **Proper status codes**: 200, 201, 400, 401, 404, 500
5. **Versioning ready**: /api/v1 structure possible
6. **Pagination ready**: Limit/offset parameters

## Testing Strategy (Future)

```
Unit Tests
  ├─ Services layer
  ├─ Utility functions
  └─ Middleware

Integration Tests
  ├─ API endpoints
  ├─ Database operations
  └─ External API calls (mocked)

E2E Tests
  └─ Complete user workflows
```

## Deployment Architecture (Production)

```
┌─────────────┐
│   Nginx     │ (Reverse proxy, SSL)
└──────┬──────┘
       │
┌──────▼──────┐
│   Node.js   │ (PM2 cluster mode)
│   Express   │
└──────┬──────┘
       │
┌──────▼──────┐
│ PostgreSQL  │ (Managed service)
└─────────────┘
```

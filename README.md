# Task Management System with Todoist Integration

A robust task management backend system that synchronizes data bi-directionally with Todoist API. Built with Node.js, TypeScript, Express.js (class-based), PostgreSQL, and Prisma ORM.

## Features

- ✅ User authentication (signup/login)
- ✅ Todoist integration and connection management
- ✅ CRUD operations for Projects and Tasks
- ✅ Bi-directional synchronization with Todoist
- ✅ Conflict detection and resolution
- ✅ Automatic retry mechanism for failed syncs
- ✅ Bulk synchronization support
- ✅ Comprehensive sync logging

## Tech Stack

- **Runtime**: Node.js
- **Language**: TypeScript
- **Framework**: Express.js (class-based controllers)
- **Database**: PostgreSQL
- **ORM**: Prisma
- **External API**: Todoist REST API v2

## Project Structure

```
task-management-backend/
├── src/
│   ├── config/          # Configuration files (env, database)
│   ├── controllers/     # Route controllers (class-based)
│   ├── services/        # Business logic layer
│   ├── middleware/      # Express middleware (auth, error handling)
│   ├── routes/          # API route definitions
│   ├── utils/           # Utility functions (errors, JWT, async handler)
│   ├── types/           # TypeScript types and interfaces
│   ├── app.ts           # Express app setup
│   └── server.ts        # Server entry point
├── prisma/
│   └── schema.prisma    # Database schema
├── .env.example         # Environment variables template
├── package.json
└── tsconfig.json
```

## Setup Instructions

### 1. Install Dependencies

```bash
cd task-management-backend
npm install
```

### 2. Configure Environment

Create a `.env` file in the root directory:

```bash
cp .env.example .env
```

Update the `.env` file with your configuration:

```env
PORT=3000
NODE_ENV=development

DATABASE_URL="postgresql://username:password@localhost:5432/task_management?schema=public"

JWT_SECRET=your_super_secret_jwt_key_here
JWT_EXPIRES_IN=7d

TODOIST_API_URL=https://api.todoist.com/rest/v2

CORS_ORIGIN=http://localhost:5173
```

### 3. Set Up PostgreSQL Database

Make sure PostgreSQL is installed and running. Create a database:

```sql
CREATE DATABASE task_management;
```

### 4. Run Prisma Migrations

```bash
npm run prisma:generate
npm run prisma:migrate
```

### 5. Start the Development Server

```bash
npm run dev
```

The server will start on `http://localhost:3000`

## API Documentation

### Base URL: `http://localhost:3000/api`

### Authentication Endpoints

#### 1. Signup
```
POST /auth/signup
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123",
  "name": "John Doe"
}
```

#### 2. Login
```
POST /auth/login
Content-Type: application/json

{
  "email": "user@example.com",
  "password": "password123"
}
```

#### 3. Connect Todoist
```
POST /auth/connect-todoist
Authorization: Bearer <token>
Content-Type: application/json

{
  "todoistToken": "your_todoist_api_token"
}
```

> Get your Todoist API token from: https://todoist.com/app/settings/integrations/developer

#### 4. Disconnect Todoist
```
POST /auth/disconnect-todoist
Authorization: Bearer <token>
```

#### 5. Get Connection Status
```
GET /auth/connection-status
Authorization: Bearer <token>
```

### Project Endpoints

#### 1. Create Project
```
POST /projects
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Personal Tasks",
  "color": "blue"
}
```

#### 2. Get All Projects
```
GET /projects
Authorization: Bearer <token>
```

#### 3. Get Project by ID
```
GET /projects/:id
Authorization: Bearer <token>
```

#### 4. Update Project
```
PUT /projects/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "Updated Project Name",
  "color": "red"
}
```

#### 5. Delete Project
```
DELETE /projects/:id
Authorization: Bearer <token>
```

#### 6. Bulk Sync Projects from Todoist
```
POST /projects/sync/bulk
Authorization: Bearer <token>
```

### Task Endpoints

#### 1. Create Task
```
POST /tasks
Authorization: Bearer <token>
Content-Type: application/json

{
  "projectId": "project-uuid",
  "title": "Complete assignment",
  "description": "Finish the task management system"
}
```

#### 2. Get All Tasks
```
GET /tasks
Authorization: Bearer <token>

# Get tasks for specific project
GET /tasks?projectId=project-uuid
```

#### 3. Get Task by ID
```
GET /tasks/:id
Authorization: Bearer <token>
```

#### 4. Update Task
```
PUT /tasks/:id
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Updated task title",
  "description": "Updated description",
  "isCompleted": true
}
```

#### 5. Delete Task
```
DELETE /tasks/:id
Authorization: Bearer <token>
```

#### 6. Bulk Sync Tasks from Todoist
```
POST /tasks/sync/bulk
Authorization: Bearer <token>

# Sync tasks for specific project
POST /tasks/sync/bulk?projectId=project-uuid
```

### Synchronization Endpoints

#### 1. Detect and Resolve Conflicts
```
POST /sync/detect-conflicts
Authorization: Bearer <token>
```

This endpoint will automatically pull external changes and only report actual conflicts where both local and external were modified after last sync.

#### 2. Resolve Conflict
```
POST /sync/resolve-conflict
Authorization: Bearer <token>
Content-Type: application/json

{
  "taskId": "task-uuid",
  "resolution": "local"  // or "external"
}
```

#### 3. Retry Failed Syncs
```
POST /sync/retry-failed
Authorization: Bearer <token>
```

#### 4. Get Sync Logs
```
GET /sync/logs?limit=50
Authorization: Bearer <token>
```

## Workflow

### Initial Setup
1. **Signup** → Create an account in the system
2. **Login** → Get authentication token
3. **Get Todoist Token** → Obtain from Todoist settings
4. **Connect Todoist** → Link your Todoist account

### Working with Projects
1. **Create Project** → Creates locally and syncs to Todoist
2. **Bulk Sync** → Pull all existing Todoist projects
3. **Update/Delete** → Changes sync automatically

### Working with Tasks
1. **Create Task** → Creates locally and syncs to Todoist
2. **Bulk Sync** → Pull all tasks from Todoist
3. **Update** → Modify task details or completion status
4. **Delete** → Removes from both systems

### Handling Conflicts
1. **Detect Conflicts** → Run periodically to find conflicts
2. **Review Conflicts** → Check conflicted tasks
3. **Resolve** → Choose local or external version
4. **Retry Failed** → Retry any failed synchronizations

## Database Schema

### Users Table
- Stores user credentials and Todoist connection info

### Projects Table
- Local projects with Todoist sync tracking
- Tracks sync status, last synced time

### Tasks Table
- Local tasks with project relationship
- Tracks both local and external update times for conflict detection

### Sync Logs Table
- Complete audit trail of all sync operations
- Useful for debugging and monitoring

## Sync Strategy

### Automatic Sync
- Tasks/Projects created or updated locally are automatically pushed to Todoist
- Sync status is tracked (PENDING, SYNCED, FAILED, CONFLICT)

### Manual Sync
- Bulk sync endpoints pull data from Todoist
- Useful for initial setup or periodic synchronization

### Conflict Resolution
- System tracks local and external update times
- Conflicts occur when both sides modified after last sync
- User chooses which version to keep

### Retry Mechanism
- Failed syncs are logged
- Retry endpoint attempts to sync all failed items
- Automatic retry can be implemented with a scheduled job

## Error Handling

- Custom error classes for different scenarios
- Global error handler middleware
- Proper HTTP status codes
- Detailed error messages in development

## Security

- JWT-based authentication
- Password hashing with bcrypt
- Protected routes require valid token
- User data isolation (users only see their own data)

## Development Tips

1. **Prisma Studio**: View/edit database data
   ```bash
   npm run prisma:studio
   ```

2. **Database Migrations**: After schema changes
   ```bash
   npm run prisma:migrate
   ```

3. **View Logs**: Check console for sync operations

4. **Testing**: Use Postman or cURL for API testing

## Production Considerations

- Set `NODE_ENV=production`
- Use strong JWT secret
- Configure proper CORS origins
- Set up database connection pooling
- Implement rate limiting
- Add request validation middleware
- Set up logging service (Winston, Pino)
- Implement scheduled sync jobs (node-cron)
- Add monitoring and alerting

## Troubleshooting

### Sync Issues
- Check Todoist token validity
- Verify network connectivity
- Check sync logs for errors

### Database Issues
- Ensure PostgreSQL is running
- Verify DATABASE_URL is correct
- Run migrations if schema changed

### Authentication Issues
- Verify JWT secret is set
- Check token expiration
- Ensure Authorization header format is correct

## License

MIT

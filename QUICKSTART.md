# Quick Start Guide

## Prerequisites
- Node.js (v16 or higher)
- PostgreSQL (v12 or higher)
- Todoist account (for API token)

## Step-by-Step Setup

### 1. Install Dependencies
```bash
cd task-management-backend
npm install
```

### 2. Set Up Database
```bash
# Create PostgreSQL database
createdb task_management

# Or using psql
psql -U postgres
CREATE DATABASE task_management;
\q
```

### 3. Configure Environment
```bash
# Copy the example env file
cp .env.example .env

# Edit .env and update:
# - DATABASE_URL with your PostgreSQL credentials
# - JWT_SECRET with a strong random string
```

### 4. Initialize Database
```bash
# Generate Prisma client
npm run prisma:generate

# Run migrations
npm run prisma:migrate
```

### 5. Start Development Server
```bash
npm run dev
```

Server will be running at: http://localhost:3000

### 6. Get Todoist API Token
1. Go to https://todoist.com/app/settings/integrations/developer
2. Scroll to "API token" section
3. Copy your API token

### 7. Test the API

#### Signup
```bash
curl -X POST http://localhost:3000/api/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123",
    "name": "Test User"
  }'
```

#### Login
```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "password123"
  }'
```

Save the token from the response!

#### Connect Todoist
```bash
curl -X POST http://localhost:3000/api/auth/connect-todoist \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "todoistToken": "YOUR_TODOIST_API_TOKEN"
  }'
```

#### Create a Project
```bash
curl -X POST http://localhost:3000/api/projects \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "name": "My First Project",
    "color": "blue"
  }'
```

#### Sync Projects from Todoist
```bash
curl -X POST http://localhost:3000/api/projects/sync/bulk \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

## Useful Commands

### Database Management
```bash
# Open Prisma Studio (visual database editor)
npm run prisma:studio

# Create new migration
npm run prisma:migrate

# Reset database (WARNING: deletes all data)
npx prisma migrate reset
```

### Development
```bash
# Start dev server with auto-reload
npm run dev

# Build for production
npm run build

# Start production server
npm start
```

## Folder Structure
```
task-management-backend/
├── src/
│   ├── config/              # App configuration
│   │   ├── index.ts         # Environment variables
│   │   └── database.ts      # Prisma client instance
│   ├── controllers/         # Route controllers (class-based)
│   │   ├── auth.controller.ts
│   │   ├── project.controller.ts
│   │   ├── task.controller.ts
│   │   └── sync.controller.ts
│   ├── services/            # Business logic
│   │   ├── auth.service.ts
│   │   ├── project.service.ts
│   │   ├── task.service.ts
│   │   ├── todoist.service.ts
│   │   └── sync.service.ts
│   ├── middleware/          # Express middleware
│   │   ├── auth.ts          # JWT authentication
│   │   └── errorHandler.ts # Global error handler
│   ├── routes/              # API routes
│   │   ├── auth.routes.ts
│   │   ├── project.routes.ts
│   │   ├── task.routes.ts
│   │   ├── sync.routes.ts
│   │   └── index.ts
│   ├── utils/               # Utility functions
│   │   ├── errors.ts        # Custom error classes
│   │   ├── jwt.ts           # JWT utilities
│   │   └── asyncHandler.ts # Async wrapper
│   ├── types/               # TypeScript types
│   │   └── index.ts
│   ├── app.ts               # Express app setup
│   └── server.ts            # Entry point
├── prisma/
│   └── schema.prisma        # Database schema
├── .env.example             # Env template
├── .gitignore
├── package.json
├── tsconfig.json
└── README.md
```

## Architecture Overview

### Layers
1. **Routes**: Define API endpoints
2. **Controllers**: Handle requests/responses
3. **Services**: Business logic and external API calls
4. **Database**: Prisma ORM with PostgreSQL

### Key Services
- **AuthService**: User authentication and Todoist connection
- **ProjectService**: Project CRUD and sync
- **TaskService**: Task CRUD and sync
- **TodoistClient**: Todoist API wrapper
- **SyncService**: Bi-directional sync engine with conflict resolution

### Sync Flow
```
Local Create/Update
    ↓
Service Layer
    ↓
Save to DB (status: PENDING)
    ↓
SyncService.syncToTodoist()
    ↓
TodoistClient API call
    ↓
Update DB (status: SYNCED/FAILED)
    ↓
Log sync operation
```

## Next Steps

1. ✅ Set up and test the basic API
2. ✅ Connect your Todoist account
3. ✅ Create some projects and tasks
4. ✅ Test bi-directional sync
5. ⏳ Implement scheduled sync jobs (optional)
6. ⏳ Add more advanced features (labels, priorities, due dates)
7. ⏳ Build frontend application

## Need Help?

- Check the main README.md for detailed API documentation
- Review Prisma schema for database structure
- Look at controller files for API examples
- Check sync.service.ts for conflict resolution logic

Happy coding! 🚀

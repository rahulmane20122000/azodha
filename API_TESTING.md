# API Testing Examples

## Environment Variables
Set these before running the commands:
```bash
export API_URL="http://localhost:3000/api"
export JWT_TOKEN="your_jwt_token_here"
export TODOIST_TOKEN="your_todoist_api_token"
```

## 1. Authentication

### Signup
```bash
curl -X POST $API_URL/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "securepassword123",
    "name": "John Doe"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "User created successfully",
  "data": {
    "user": {
      "id": "uuid",
      "email": "john@example.com",
      "name": "John Doe",
      "isConnected": false
    },
    "token": "jwt_token_here"
  }
}
```

### Login
```bash
curl -X POST $API_URL/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "securepassword123"
  }'
```

### Connect Todoist
```bash
curl -X POST $API_URL/auth/connect-todoist \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -d "{
    \"todoistToken\": \"$TODOIST_TOKEN\"
  }"
```

### Check Connection Status
```bash
curl -X GET $API_URL/auth/connection-status \
  -H "Authorization: Bearer $JWT_TOKEN"
```

### Disconnect Todoist
```bash
curl -X POST $API_URL/auth/disconnect-todoist \
  -H "Authorization: Bearer $JWT_TOKEN"
```

## 2. Projects

### Create Project
```bash
curl -X POST $API_URL/projects \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -d '{
    "name": "Work Tasks",
    "color": "red"
  }'
```

**Response:**
```json
{
  "success": true,
  "message": "Project created successfully",
  "data": {
    "id": "project-uuid",
    "userId": "user-uuid",
    "name": "Work Tasks",
    "color": "red",
    "syncStatus": "SYNCED",
    "todoistId": "todoist-project-id",
    "lastSyncedAt": "2026-01-28T10:00:00.000Z",
    "createdAt": "2026-01-28T10:00:00.000Z",
    "updatedAt": "2026-01-28T10:00:00.000Z"
  }
}
```

### Get All Projects
```bash
curl -X GET $API_URL/projects \
  -H "Authorization: Bearer $JWT_TOKEN"
```

### Get Project by ID
```bash
export PROJECT_ID="project-uuid-here"
curl -X GET $API_URL/projects/$PROJECT_ID \
  -H "Authorization: Bearer $JWT_TOKEN"
```

### Update Project
```bash
curl -X PUT $API_URL/projects/$PROJECT_ID \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -d '{
    "name": "Updated Work Tasks",
    "color": "blue"
  }'
```

### Delete Project
```bash
curl -X DELETE $API_URL/projects/$PROJECT_ID \
  -H "Authorization: Bearer $JWT_TOKEN"
```

### Bulk Sync Projects from Todoist
```bash
curl -X POST $API_URL/projects/sync/bulk \
  -H "Authorization: Bearer $JWT_TOKEN"
```

**Response:**
```json
{
  "success": true,
  "message": "Projects synced successfully",
  "data": {
    "totalSynced": 5,
    "results": [
      {
        "action": "created",
        "project": { "id": "...", "name": "..." }
      },
      {
        "action": "updated",
        "project": { "id": "...", "name": "..." }
      }
    ]
  }
}
```

## 3. Tasks

### Create Task
```bash
curl -X POST $API_URL/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -d "{
    \"projectId\": \"$PROJECT_ID\",
    \"title\": \"Complete project documentation\",
    \"description\": \"Write comprehensive API docs\"
  }"
```

**Response:**
```json
{
  "success": true,
  "message": "Task created successfully",
  "data": {
    "id": "task-uuid",
    "userId": "user-uuid",
    "projectId": "project-uuid",
    "title": "Complete project documentation",
    "description": "Write comprehensive API docs",
    "isCompleted": false,
    "syncStatus": "SYNCED",
    "todoistId": "todoist-task-id",
    "lastSyncedAt": "2026-01-28T10:00:00.000Z",
    "createdAt": "2026-01-28T10:00:00.000Z",
    "updatedAt": "2026-01-28T10:00:00.000Z"
  }
}
```

### Get All Tasks
```bash
# All tasks
curl -X GET $API_URL/tasks \
  -H "Authorization: Bearer $JWT_TOKEN"

# Tasks for specific project
curl -X GET "$API_URL/tasks?projectId=$PROJECT_ID" \
  -H "Authorization: Bearer $JWT_TOKEN"
```

### Get Task by ID
```bash
export TASK_ID="task-uuid-here"
curl -X GET $API_URL/tasks/$TASK_ID \
  -H "Authorization: Bearer $JWT_TOKEN"
```

### Update Task
```bash
# Update title and description
curl -X PUT $API_URL/tasks/$TASK_ID \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -d '{
    "title": "Updated task title",
    "description": "Updated description"
  }'

# Mark as completed
curl -X PUT $API_URL/tasks/$TASK_ID \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -d '{
    "isCompleted": true
  }'
```

### Delete Task
```bash
curl -X DELETE $API_URL/tasks/$TASK_ID \
  -H "Authorization: Bearer $JWT_TOKEN"
```

### Bulk Sync Tasks from Todoist
```bash
# Sync all tasks
curl -X POST $API_URL/tasks/sync/bulk \
  -H "Authorization: Bearer $JWT_TOKEN"

# Sync tasks for specific project
curl -X POST "$API_URL/tasks/sync/bulk?projectId=$PROJECT_ID" \
  -H "Authorization: Bearer $JWT_TOKEN"
```

## 4. Synchronization & Conflict Resolution

### Detect Conflicts
```bash
curl -X POST $API_URL/sync/detect-conflicts \
  -H "Authorization: Bearer $JWT_TOKEN"
```

**Response:**
```json
{
  "success": true,
  "message": "Conflict detection completed",
  "data": {
    "conflictsDetected": 2,
    "conflicts": [
      {
        "taskId": "task-uuid",
        "localData": {
          "title": "Local version",
          "description": "Modified locally",
          "isCompleted": false,
          "updatedAt": "2026-01-28T10:30:00.000Z"
        },
        "externalData": {
          "title": "External version",
          "description": "Modified in Todoist",
          "isCompleted": true,
          "updatedAt": "2026-01-28T10:35:00.000Z"
        }
      }
    ]
  }
}
```

### Resolve Conflict (Keep Local)
```bash
curl -X POST $API_URL/sync/resolve-conflict \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -d "{
    \"taskId\": \"$TASK_ID\",
    \"resolution\": \"local\"
  }"
```

### Resolve Conflict (Keep External)
```bash
curl -X POST $API_URL/sync/resolve-conflict \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -d "{
    \"taskId\": \"$TASK_ID\",
    \"resolution\": \"external\"
  }"
```

### Retry Failed Syncs
```bash
curl -X POST $API_URL/sync/retry-failed \
  -H "Authorization: Bearer $JWT_TOKEN"
```

**Response:**
```json
{
  "success": true,
  "message": "Failed syncs retried",
  "data": {
    "retriedProjects": 1,
    "retriedTasks": 3
  }
}
```

### Get Sync Logs
```bash
# Get last 50 logs (default)
curl -X GET $API_URL/sync/logs \
  -H "Authorization: Bearer $JWT_TOKEN"

# Get last 100 logs
curl -X GET "$API_URL/sync/logs?limit=100" \
  -H "Authorization: Bearer $JWT_TOKEN"
```

**Response:**
```json
{
  "success": true,
  "data": [
    {
      "id": "log-uuid",
      "userId": "user-uuid",
      "entityType": "task",
      "entityId": "task-uuid",
      "operation": "CREATE",
      "status": "SUCCESS",
      "errorMessage": null,
      "retryCount": 0,
      "createdAt": "2026-01-28T10:00:00.000Z"
    },
    {
      "id": "log-uuid-2",
      "entityType": "project",
      "entityId": "project-uuid",
      "operation": "UPDATE",
      "status": "FAILED",
      "errorMessage": "Network timeout",
      "retryCount": 1,
      "createdAt": "2026-01-28T09:30:00.000Z"
    }
  ]
}
```

## 5. Testing Complete Workflow

### Complete Workflow Script
```bash
#!/bin/bash

# 1. Signup
echo "1. Signing up..."
SIGNUP_RESPONSE=$(curl -s -X POST $API_URL/auth/signup \
  -H "Content-Type: application/json" \
  -d '{
    "email": "test@example.com",
    "password": "test123",
    "name": "Test User"
  }')

JWT_TOKEN=$(echo $SIGNUP_RESPONSE | jq -r '.data.token')
echo "JWT Token: $JWT_TOKEN"

# 2. Connect Todoist
echo "2. Connecting Todoist..."
curl -s -X POST $API_URL/auth/connect-todoist \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -d "{\"todoistToken\": \"$TODOIST_TOKEN\"}" | jq

# 3. Sync existing projects
echo "3. Syncing projects from Todoist..."
curl -s -X POST $API_URL/projects/sync/bulk \
  -H "Authorization: Bearer $JWT_TOKEN" | jq

# 4. Create a new project
echo "4. Creating new project..."
PROJECT_RESPONSE=$(curl -s -X POST $API_URL/projects \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -d '{
    "name": "Test Project",
    "color": "green"
  }')

PROJECT_ID=$(echo $PROJECT_RESPONSE | jq -r '.data.id')
echo "Project ID: $PROJECT_ID"

# 5. Create a task
echo "5. Creating task..."
TASK_RESPONSE=$(curl -s -X POST $API_URL/tasks \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -d "{
    \"projectId\": \"$PROJECT_ID\",
    \"title\": \"Test Task\",
    \"description\": \"This is a test task\"
  }")

TASK_ID=$(echo $TASK_RESPONSE | jq -r '.data.id')
echo "Task ID: $TASK_ID"

# 6. Update task
echo "6. Updating task..."
curl -s -X PUT $API_URL/tasks/$TASK_ID \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $JWT_TOKEN" \
  -d '{
    "isCompleted": true
  }' | jq

# 7. Get sync logs
echo "7. Checking sync logs..."
curl -s -X GET "$API_URL/sync/logs?limit=10" \
  -H "Authorization: Bearer $JWT_TOKEN" | jq

echo "Workflow complete!"
```

## Error Responses

### 400 Bad Request
```json
{
  "success": false,
  "message": "Validation error message"
}
```

### 401 Unauthorized
```json
{
  "success": false,
  "message": "Invalid or expired token"
}
```

### 404 Not Found
```json
{
  "success": false,
  "message": "Resource not found"
}
```

### 409 Conflict
```json
{
  "success": false,
  "message": "Conflict detected"
}
```

### 500 Internal Server Error
```json
{
  "success": false,
  "message": "Internal server error"
}
```

## Tips

1. **Save your JWT token** after login/signup for subsequent requests
2. **Get Todoist token** from https://todoist.com/app/settings/integrations/developer
3. **Use jq** for pretty JSON output: `curl ... | jq`
4. **Check sync status** in project/task responses
5. **Monitor sync logs** to troubleshoot issues
6. **Run conflict detection** periodically
7. **Retry failed syncs** if network issues occur

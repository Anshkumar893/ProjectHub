# Auth-Gated App Testing Playbook for ProjectHub

## Step 1: Create Test User & Session

```bash
mongosh --eval "
use('test_database');
var userId = 'test-user-' + Date.now();
var sessionToken = 'test_session_' + Date.now();
db.users.insertOne({
  user_id: userId,
  email: 'test.user.' + Date.now() + '@projecthub.com',
  name: 'Test Developer',
  picture: 'https://via.placeholder.com/150',
  bio: 'Full-stack developer testing ProjectHub',
  headline: 'Senior Developer',
  skills: ['React', 'Python', 'FastAPI', 'MongoDB'],
  experience_level: 'EXPERT',
  followers_count: 0,
  projects_count: 0,
  bookmarks_count: 0,
  created_at: new Date()
});
db.user_sessions.insertOne({
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000),
  created_at: new Date()
});
print('Session token: ' + sessionToken);
print('User ID: ' + userId);
"
```

## Step 2: Test Backend API Endpoints

### Auth Endpoints
```bash
# Test /api/auth/me
curl -X GET "https://hub-dev.preview.emergentagent.com/api/auth/me" \
  -H "Authorization: Bearer YOUR_SESSION_TOKEN"
```

### Project Endpoints
```bash
# Get all projects
curl -X GET "https://hub-dev.preview.emergentagent.com/api/projects"

# Create project
curl -X POST "https://hub-dev.preview.emergentagent.com/api/projects" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_SESSION_TOKEN" \
  -d '{
    "title": "Test Project",
    "short_description": "Testing ProjectHub functionality",
    "full_description": "This is a test project to verify all features work correctly",
    "technology_stack": ["React", "FastAPI", "MongoDB"],
    "category": "Web App",
    "status": "DEVELOPMENT",
    "tags": ["test", "mvp"]
  }'
```

## Step 3: Browser Testing with Playwright

Set cookie and test protected routes:

```javascript
await page.context().addCookies([{
    "name": "session_token",
    "value": "YOUR_SESSION_TOKEN",
    "domain": "hub-dev.preview.emergentagent.com",
    "path": "/",
    "httpOnly": true,
    "secure": true,
    "sameSite": "None"
}]);

await page.goto("https://hub-dev.preview.emergentagent.com/dashboard");
```

## Database Verification

```bash
# Check user data
mongosh --eval "
use('test_database');
db.users.find().limit(2).pretty();
db.user_sessions.find().limit(2).pretty();
"
```

## Cleanup Test Data

```bash
mongosh --eval "
use('test_database');
db.users.deleteMany({email: /test\.user\./});
db.user_sessions.deleteMany({session_token: /test_session/});
db.projects.deleteMany({title: /Test Project/});
"
```

## Success Indicators

✅ `/api/auth/me` returns user data with user_id field
✅ Dashboard loads without redirect to login
✅ Can create projects successfully
✅ Can view project details
✅ Can add milestones and updates
✅ Follow/bookmark functionality works
✅ AI features generate responses

## Failure Indicators

❌ "User not found" errors
❌ 401 Unauthorized responses
❌ Redirect to login page from protected routes
❌ MongoDB _id serialization errors

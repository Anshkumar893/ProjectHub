# ProjectHub - Product Requirements Document

## Vision
ProjectHub is a project-centric social network where PROJECTS are the primary entities, not users. It enables developers, designers, and creators to document their complete development journey from idea to deployment.

## Core Philosophy
- Projects are living entities with history, milestones, and followers
- Focus on "What are you building?" not "What are you doing?"
- Transparency in the development process
- Learning through shared journeys

## Tech Stack (Updated)

### Backend (Node.js/Express)
- **Runtime**: Node.js 20.x (ES Modules)
- **Framework**: Express.js 4.21
- **Database**: MongoDB with Mongoose ODM 8.9
- **Auth**: Emergent Google OAuth + session-based cookies (httpOnly, secure, 7-day expiry)
- **AI**: OpenAI GPT-5.2 via Emergent LLM proxy (universal key)
- **Security**: helmet, compression, cors, cookie-parser
- **Logging**: morgan (dev format)

### Frontend
- React 19
- React Router 7
- Shadcn UI components
- Axios (with credentials)
- Sonner for toasts
- Phosphor Icons

### Design
- Dark developer brutalist theme
- Electric & Neon color scheme (#00E5FF cyan, #FF007F pink, #00FF66 green)
- Cabinet Grotesk for headings, IBM Plex Sans body, JetBrains Mono for code

## Backend Architecture (Node.js)

```
/app/backend/
├── server.js              # Express entry point
├── package.json
├── .env
├── config/
│   └── db.js             # Mongoose connection
├── models/               # Mongoose schemas
│   ├── User.js
│   ├── Project.js
│   ├── Milestone.js
│   ├── TimelineUpdate.js
│   ├── Follow.js
│   ├── Bookmark.js
│   ├── Notification.js
│   └── UserSession.js
├── middleware/
│   └── auth.js           # requireAuth + optionalAuth
├── services/
│   └── aiService.js      # Emergent LLM proxy client
└── routes/               # Express routers
    ├── auth.js
    ├── users.js
    ├── projects.js       # includes follow/bookmark
    ├── milestones.js
    ├── updates.js
    ├── notifications.js
    └── ai.js
```

## API Endpoints (all prefixed with /api)

### Auth
- `POST /api/auth/session` - Exchange session_id, set cookie
- `GET /api/auth/me` - Current user
- `POST /api/auth/logout` - Clear session

### Users
- `GET /api/users/:userId` - Get user profile
- `PATCH /api/users/me` - Update own profile
- `GET /api/users/:userId/projects` - List user's projects
- `GET /api/users/me/bookmarks` - User's bookmarks

### Projects
- `POST /api/projects` - Create
- `GET /api/projects` - List with filters (status, category, tech, limit, skip)
- `GET /api/projects/:id` - Detail (with owner info)
- `PATCH /api/projects/:id` - Update (owner only)
- `DELETE /api/projects/:id` - Delete (owner only)
- `POST/DELETE /api/projects/:id/follow` - Follow/unfollow
- `POST/DELETE /api/projects/:id/bookmark` - Bookmark
- `GET /api/projects/:id/is-following` - Check follow state
- `GET /api/projects/:id/is-bookmarked` - Check bookmark state

### Milestones
- `POST /api/projects/:id/milestones` - Create
- `GET /api/projects/:id/milestones` - List
- `PATCH /api/milestones/:id` - Update (auto-recalculates project progress)
- `DELETE /api/milestones/:id` - Delete

### Timeline Updates
- `POST /api/projects/:id/updates` - Create (async AI summary generated)
- `GET /api/projects/:id/updates` - List
- `GET /api/updates/:id` - Get single update

### Notifications
- `GET /api/notifications` - List
- `PATCH /api/notifications/:id/read`
- `POST /api/notifications/read-all`

### AI
- `POST /api/ai/project-summary` - GPT-5.2 summary
- `POST /api/ai/roadmap-suggestions` - Parsed 5-step roadmap

## Migration History

### v1.0 - Initial MVP (FastAPI + Python)
- Complete implementation in FastAPI + Motor
- All features tested and working

### v2.0 - Node.js/Express Migration (Feb 2026)
- Full backend rewrite in Node.js 20 + Express 4 + Mongoose 8
- Preserved 100% API contract (zero frontend changes)
- Supervisor config updated: `node --watch server.js`
- Emergent LLM key works via direct HTTPS calls to `integrations.emergentagent.com/llm/chat/completions`
- All 12 backend endpoints verified working end-to-end
- Original Python code backed up to `/app/backend_python_backup/`

## What's Been Implemented

### Backend (v2.0 - Node.js/Express)
- Emergent Google OAuth session flow
- Full projects CRUD with visibility control
- 12 project lifecycle states (IDEA → COMPLETED → ARCHIVED)
- Milestones with automatic progress calculation
- Timeline updates with async AI summarization
- Follow / bookmark system with notification creation
- AI features via GPT-5.2 (summary + roadmap)
- Mongoose schemas with indexes on all query fields
- Auth middleware supports cookie + Bearer token
- Global error handler + 404 handler

### Frontend
- Landing page with hero + features grid
- Auth callback handler with URL fragment session_id parsing
- Protected route wrapper
- Dashboard with quick actions + project feed
- Create project form with AI summary generation
- Project detail with milestones, timeline updates, AI roadmap
- Explore page with search + status filter
- Header with user menu (avatar dropdown)

## Prioritized Backlog

### P0 (Ready to build next)
- Comments & discussions on updates
- Reactions system (like, celebrate, insightful, etc.)
- User profile page with portfolio view

### P1
- Real-time via Socket.IO (notifications, presence)
- Redis caching for trending/popular projects
- Advanced search (technology, tags, categories)
- Notifications inbox UI

### P2
- Comments with nested replies
- Analytics dashboard
- GitHub sync integration
- Media uploads via Cloudinary
- JWT + Refresh tokens (currently session-cookie based)

## Success Metrics
- Projects created
- Active development journeys documented
- Follower engagement per project
- AI feature usage rate
- User retention (7-day)

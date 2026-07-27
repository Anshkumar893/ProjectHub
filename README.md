# ProjectHub

A project-centric social network where **projects are the primary entities**, not users. Document your complete development journey — from idea to deployment. Track milestones, post timeline updates, follow projects, and get AI-powered insights.

**Stack**: Node.js/Express + MongoDB + React + Tailwind + OpenAI GPT-5.2

---

## Prerequisites

Before running the app locally, install:

| Tool          | Version  | Install                                              |
| ------------- | -------- | ---------------------------------------------------- |
| **Node.js**   | 20.x LTS | https://nodejs.org/                                  |
| **Yarn**      | 1.22+    | `npm install -g yarn`                                |
| **MongoDB**   | 7.x+     | https://www.mongodb.com/try/download/community       |
|               |          | *(or use MongoDB Atlas free tier — cloud alternative)* |

Verify installations:

```bash
node --version    # v20.x.x
yarn --version    # 1.22.x
mongod --version  # 7.x.x
```

---

## 1. Clone the Repo

```bash
git clone https://github.com/YOUR_USERNAME/projecthub.git
cd projecthub
```

---

## 2. Start MongoDB

**Option A — Local MongoDB:**

```bash
# macOS (Homebrew)
brew services start mongodb-community

# Linux (systemd)
sudo systemctl start mongod

# Windows
net start MongoDB

# Or run directly (any OS):
mongod --dbpath ./data/db
```

MongoDB should be listening on `mongodb://localhost:27017`.

**Option B — MongoDB Atlas (cloud, free tier):**

1. Sign up at https://www.mongodb.com/cloud/atlas
2. Create a free M0 cluster
3. Get your connection string (looks like `mongodb+srv://user:pass@cluster.mongodb.net/`)
4. Use that string as `MONGO_URL` in the backend `.env` below.

---

## 3. Backend Setup (Node.js/Express)

```bash
cd backend
yarn install
```

Create `backend/.env` with these values:

```env
MONGO_URL="mongodb://localhost:27017"
DB_NAME="projecthub"
CORS_ORIGINS="http://localhost:3000"
EMERGENT_LLM_KEY="sk-emergent-YOUR_KEY_HERE"
EMERGENT_LLM_URL="https://integrations.emergentagent.com/llm/chat/completions"
PORT=8001
```

**Where do I get `EMERGENT_LLM_KEY`?**

- If you built this app on Emergent, the key is in your Emergent profile → Universal Key section. **You'll need to top up credits to use AI features.**
- Alternatively, replace the AI service to use your own OpenAI key — see [Using Your Own OpenAI Key](#using-your-own-openai-key) below.

Start the backend:

```bash
yarn start
# or for auto-reload during development:
node --watch server.js
```

You should see:

```
✓ MongoDB connected: projecthub
✓ ProjectHub server running on http://0.0.0.0:8001
```

Test it:

```bash
curl http://localhost:8001/api/
# {"message":"Hello World","service":"ProjectHub Backend","version":"2.0.0-nodejs"}
```

---

## 4. Frontend Setup (React)

Open a **new terminal**:

```bash
cd frontend
yarn install
```

Create `frontend/.env`:

```env
REACT_APP_BACKEND_URL=http://localhost:8001
```

Start the frontend:

```bash
yarn start
```

The app opens at **http://localhost:3000**. You should see the ProjectHub landing page.

---

## 5. Sign In

ProjectHub uses **Emergent Google OAuth** for authentication.

**Important**: The OAuth flow currently redirects through `auth.emergentagent.com`. When running locally, the redirect URL is derived from `window.location.origin` (so it becomes `http://localhost:3000/dashboard`).

- If you're running purely locally, the OAuth callback may not work because Emergent Auth is tied to registered redirect URLs.
- **Workaround for local dev**: manually create a session in MongoDB — see [Local Dev Login Bypass](#local-dev-login-bypass) below.

---

## Local Dev Login Bypass (no OAuth needed)

Run this in a terminal to create a test user + session:

```bash
mongosh --eval "
use('projecthub');
var userId = 'user_local_dev';
var sessionToken = 'local_dev_token_' + Date.now();
db.users.insertOne({
  user_id: userId,
  email: 'dev@localhost',
  name: 'Local Dev',
  picture: null,
  skills: [], experience_level: 'EXPERT',
  followers_count: 0, projects_count: 0, bookmarks_count: 0,
  created_at: new Date(), updated_at: new Date()
});
db.user_sessions.insertOne({
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 30*24*60*60*1000),
  created_at: new Date()
});
print('Session token: ' + sessionToken);
"
```

Copy the printed token. In your browser at `http://localhost:3000`, open DevTools → Console and paste:

```javascript
document.cookie = "session_token=PASTE_YOUR_TOKEN_HERE; path=/; SameSite=Lax";
window.location.href = "/dashboard";
```

You're in — full access as the local dev user.

---

## Using Your Own OpenAI Key

Instead of the Emergent LLM proxy, use OpenAI directly.

Edit `backend/services/aiService.js` — change the `chatCompletion` function:

```js
import axios from 'axios';

const OPENAI_KEY = process.env.OPENAI_API_KEY;

export const chatCompletion = async (systemMessage, userMessage, model = 'gpt-4o-mini') => {
  const response = await axios.post(
    'https://api.openai.com/v1/chat/completions',
    {
      model,
      messages: [
        { role: 'system', content: systemMessage },
        { role: 'user', content: userMessage },
      ],
    },
    { headers: { Authorization: `Bearer ${OPENAI_KEY}` } }
  );
  return response.data.choices[0].message.content;
};
```

Add to `backend/.env`:

```env
OPENAI_API_KEY=sk-...your-openai-key...
```

Restart the backend.

---

## Project Structure

```
projecthub/
├── backend/
│   ├── server.js              # Express entry
│   ├── config/db.js           # Mongoose connection
│   ├── models/                # Mongoose schemas
│   ├── middleware/auth.js     # Session auth
│   ├── routes/                # Express routers (/api/*)
│   ├── services/aiService.js  # LLM integration
│   ├── package.json
│   └── .env                   # NOT committed - create yourself
│
├── frontend/
│   ├── src/
│   │   ├── App.js
│   │   ├── pages/             # Landing, Dashboard, ProjectDetail, etc.
│   │   ├── components/        # Header, ProjectCard, MilestoneList, etc.
│   │   ├── contexts/          # AuthContext
│   │   ├── hooks/             # useProjectData
│   │   └── services/api.js    # Axios API client
│   ├── package.json
│   └── .env                   # NOT committed - create yourself
│
└── README.md                  # this file
```

---

## API Endpoints

All endpoints prefixed with `/api`:

### Auth
- `POST /auth/session` — Exchange OAuth session_id, set cookie
- `GET /auth/me` — Current user (requires auth)
- `POST /auth/logout` — Revoke session

### Projects
- `GET /projects` — List (filters: status, category, tech, limit, skip)
- `POST /projects` — Create (auth)
- `GET /projects/:id` — Detail (includes owner info)
- `PATCH /projects/:id` — Update (owner only)
- `DELETE /projects/:id` — Delete (owner only)
- `POST/DELETE /projects/:id/follow` — Follow/unfollow
- `POST/DELETE /projects/:id/bookmark` — Bookmark
- `GET /projects/:id/is-following` — Check follow state
- `GET /projects/:id/is-bookmarked` — Check bookmark state

### Milestones
- `POST /projects/:id/milestones` — Create
- `GET /projects/:id/milestones` — List
- `PATCH /milestones/:id` — Update (auto-recalculates progress)
- `DELETE /milestones/:id` — Delete

### Timeline Updates
- `POST /projects/:id/updates` — Create (async AI summary generated)
- `GET /projects/:id/updates` — List
- `GET /updates/:id` — Get single update

### AI
- `POST /ai/project-summary` — GPT-5.2 project summary
- `POST /ai/roadmap-suggestions` — 5-step AI roadmap

### Users
- `GET /users/:id` — Profile
- `PATCH /users/me` — Update own profile
- `GET /users/:id/projects` — Their projects
- `GET /users/me/bookmarks` — Own bookmarks

### Notifications
- `GET /notifications` — List
- `PATCH /notifications/:id/read`
- `POST /notifications/read-all`

---

## Common Issues

**Backend fails: `MongoServerError: connect ECONNREFUSED`**
→ MongoDB isn't running. Start it (see step 2).

**Frontend fails: `Module not found: axios`**
→ Run `yarn install` in `frontend/`.

**AI endpoints return 500**
→ Check `EMERGENT_LLM_KEY` is set in `backend/.env` and has credit balance, or switch to OpenAI (see [Using Your Own OpenAI Key](#using-your-own-openai-key)).

**Login redirects but never returns**
→ You're likely running outside the Emergent domain. Use the [Local Dev Login Bypass](#local-dev-login-bypass).

**Port 8001 or 3000 already in use**
→ Change `PORT` in `backend/.env` and `REACT_APP_BACKEND_URL` in `frontend/.env` accordingly.

---

## Deploy to Production

- **Vercel** (frontend): Add `REACT_APP_BACKEND_URL` env var pointing to your backend URL
- **Railway / Render / Fly.io** (backend + MongoDB): Deploy `backend/` folder, set all `.env` vars
- **MongoDB Atlas** (production DB): Use the connection string as `MONGO_URL`

For CORS to work across domains, update `CORS_ORIGINS` in backend `.env`:

```env
CORS_ORIGINS="https://your-frontend.vercel.app,https://your-custom-domain.com"
```

---

## License

MIT — do whatever you want.

## Built With

- Node.js 20 · Express 4 · Mongoose 8 · React 19 · Tailwind CSS 3
- OpenAI GPT-5.2 (via Emergent LLM proxy)
- Shadcn UI · Phosphor Icons · Sonner

# ProjectHub - Product Requirements Document

## Vision
ProjectHub is a project-centric social network where PROJECTS are the primary entities, not users. It enables developers, designers, and creators to document their complete development journey from idea to deployment.

## Core Philosophy
- Projects are living entities with history, milestones, and followers
- Focus on "What are you building?" not "What are you doing?"
- Transparency in the development process
- Learning through shared journeys

## MVP Features (Phase 1)

### 1. Authentication
- Google OAuth via Emergent Auth
- Session management with 7-day tokens
- User profiles with portfolio view

### 2. Projects
- Create/edit/delete projects
- Project lifecycle states: IDEA → PLANNING → DEVELOPMENT → DEPLOYED → ARCHIVED
- Technology stack tagging
- Public/private visibility
- Cover images
- Repository and demo URL links

### 3. Timeline Updates
- Development updates with rich text content
- Media attachments
- AI-generated summaries
- Chronological timeline view

### 4. Milestones
- Create milestones for projects
- Track completion status
- Automatic progress calculation
- Order management

### 5. Social Features
- Follow projects (not users)
- Bookmark projects
- Notification system for follows, updates, milestones

### 6. AI Integration
- Project summaries using GPT-5.2
- Roadmap suggestions
- Technology recommendations
- Update summarization

### 7. Discovery
- Browse public projects
- Filter by status, category, technology
- User portfolios showing all projects

## Technical Stack

### Backend
- FastAPI (Python)
- MongoDB with Motor (async driver)
- Emergent Google OAuth
- OpenAI GPT-5.2 for AI features
- Gemini Nano Banana for image generation

### Frontend
- React 19
- React Router 7
- Shadcn UI components
- Axios for API calls
- Sonner for notifications
- Phosphor Icons

### Design
- Dark developer brutalist theme
- Electric & Neon color scheme
- Cabinet Grotesk for headings
- IBM Plex Sans for body text
- JetBrains Mono for code

## API Structure
All endpoints prefixed with `/api`:

- `/api/auth/*` - Authentication
- `/api/projects/*` - Project management
- `/api/updates/*` - Timeline updates
- `/api/milestones/*` - Milestone management
- `/api/users/*` - User profiles
- `/api/notifications/*` - Notifications
- `/api/ai/*` - AI features

## Future Enhancements (Post-MVP)
- Real-time collaboration
- Code snippets and documentation
- Analytics dashboard
- Comments and discussions
- Reactions system
- GitHub integration
- Advanced search
- Communities and tags
- Mentorship system

## Success Metrics
- Projects created
- Active development journeys
- Follower engagement
- AI feature usage
- User retention

from fastapi import FastAPI, APIRouter, HTTPException, Response, Request, Depends, Header
from fastapi.responses import StreamingResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict, EmailStr
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime, timezone, timedelta
from enum import Enum
import httpx
from emergentintegrations.llm.chat import LlmChat, UserMessage, TextDelta, StreamDone
import asyncio


ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Environment variables
EMERGENT_LLM_KEY = os.getenv("EMERGENT_LLM_KEY")

# Create the main app
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")


# ============ ENUMS ============
class ProjectStatus(str, Enum):
    IDEA = "IDEA"
    PLANNING = "PLANNING"
    RESEARCH = "RESEARCH"
    DESIGN = "DESIGN"
    BACKEND = "BACKEND"
    FRONTEND = "FRONTEND"
    INTEGRATION = "INTEGRATION"
    TESTING = "TESTING"
    DEPLOYMENT = "DEPLOYMENT"
    MAINTENANCE = "MAINTENANCE"
    COMPLETED = "COMPLETED"
    ARCHIVED = "ARCHIVED"


class MilestoneStatus(str, Enum):
    PENDING = "PENDING"
    IN_PROGRESS = "IN_PROGRESS"
    COMPLETED = "COMPLETED"


class ProjectVisibility(str, Enum):
    PUBLIC = "PUBLIC"
    PRIVATE = "PRIVATE"


class NotificationType(str, Enum):
    FOLLOW = "FOLLOW"
    MILESTONE = "MILESTONE"
    UPDATE = "UPDATE"
    COMMENT = "COMMENT"


# ============ MODELS ============
class User(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    user_id: str = Field(default_factory=lambda: f"user_{uuid.uuid4().hex[:12]}")
    email: EmailStr
    name: str
    picture: Optional[str] = None
    bio: Optional[str] = None
    headline: Optional[str] = None
    location: Optional[str] = None
    website: Optional[str] = None
    github: Optional[str] = None
    skills: List[str] = Field(default_factory=list)
    experience_level: Optional[str] = "BEGINNER"  # BEGINNER, INTERMEDIATE, EXPERT
    followers_count: int = 0
    projects_count: int = 0
    bookmarks_count: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class UserUpdate(BaseModel):
    name: Optional[str] = None
    bio: Optional[str] = None
    headline: Optional[str] = None
    location: Optional[str] = None
    website: Optional[str] = None
    github: Optional[str] = None
    skills: Optional[List[str]] = None
    experience_level: Optional[str] = None


class Project(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    project_id: str = Field(default_factory=lambda: f"proj_{uuid.uuid4().hex[:12]}")
    owner_id: str
    title: str
    short_description: str
    full_description: Optional[str] = None
    cover_image: Optional[str] = None
    repository_url: Optional[str] = None
    demo_url: Optional[str] = None
    technology_stack: List[str] = Field(default_factory=list)
    category: Optional[str] = None
    visibility: ProjectVisibility = ProjectVisibility.PUBLIC
    status: ProjectStatus = ProjectStatus.IDEA
    progress: int = 0
    followers_count: int = 0
    updates_count: int = 0
    bookmarks_count: int = 0
    tags: List[str] = Field(default_factory=list)
    ai_summary: Optional[str] = None
    started_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class ProjectCreate(BaseModel):
    title: str
    short_description: str
    full_description: Optional[str] = None
    cover_image: Optional[str] = None
    repository_url: Optional[str] = None
    demo_url: Optional[str] = None
    technology_stack: List[str] = Field(default_factory=list)
    category: Optional[str] = None
    visibility: ProjectVisibility = ProjectVisibility.PUBLIC
    status: ProjectStatus = ProjectStatus.IDEA
    tags: List[str] = Field(default_factory=list)


class ProjectUpdate(BaseModel):
    title: Optional[str] = None
    short_description: Optional[str] = None
    full_description: Optional[str] = None
    cover_image: Optional[str] = None
    repository_url: Optional[str] = None
    demo_url: Optional[str] = None
    technology_stack: Optional[List[str]] = None
    category: Optional[str] = None
    visibility: Optional[ProjectVisibility] = None
    status: Optional[ProjectStatus] = None
    tags: Optional[List[str]] = None


class TimelineUpdate(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    update_id: str = Field(default_factory=lambda: f"upd_{uuid.uuid4().hex[:12]}")
    project_id: str
    author_id: str
    title: str
    content: str
    media: List[str] = Field(default_factory=list)
    ai_summary: Optional[str] = None
    reactions_count: int = 0
    comments_count: int = 0
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class TimelineUpdateCreate(BaseModel):
    title: str
    content: str
    media: List[str] = Field(default_factory=list)


class Milestone(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    milestone_id: str = Field(default_factory=lambda: f"mile_{uuid.uuid4().hex[:12]}")
    project_id: str
    title: str
    description: Optional[str] = None
    status: MilestoneStatus = MilestoneStatus.PENDING
    order: int = 0
    estimated_date: Optional[datetime] = None
    completed_date: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class MilestoneCreate(BaseModel):
    title: str
    description: Optional[str] = None
    order: int = 0
    estimated_date: Optional[datetime] = None


class MilestoneUpdateModel(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    status: Optional[MilestoneStatus] = None
    order: Optional[int] = None
    estimated_date: Optional[datetime] = None


class Follow(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    user_id: str
    project_id: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Bookmark(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    user_id: str
    project_id: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class Notification(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    notification_id: str = Field(default_factory=lambda: f"notif_{uuid.uuid4().hex[:12]}")
    recipient_id: str
    sender_id: Optional[str] = None
    type: NotificationType
    entity_type: str  # "project", "update", "milestone"
    entity_id: str
    message: str
    read: bool = False
    read_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class AIInsight(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    insight_id: str = Field(default_factory=lambda: f"ai_{uuid.uuid4().hex[:12]}")
    project_id: str
    summary: Optional[str] = None
    recommendations: List[str] = Field(default_factory=list)
    roadmap: List[str] = Field(default_factory=list)
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


class UserSession(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    user_id: str
    session_token: str
    expires_at: datetime
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))


# ============ AUTH HELPER ============
async def get_current_user(request: Request, authorization: Optional[str] = Header(None)) -> str:
    """Extract user_id from session_token (cookie or Authorization header)"""
    session_token = None
    
    # Check cookie first
    if "session_token" in request.cookies:
        session_token = request.cookies["session_token"]
    # Fallback to Authorization header
    elif authorization and authorization.startswith("Bearer "):
        session_token = authorization.replace("Bearer ", "")
    
    if not session_token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # Validate session
    session_doc = await db.user_sessions.find_one({"session_token": session_token}, {"_id": 0})
    if not session_doc:
        raise HTTPException(status_code=401, detail="Invalid session")
    
    # Check expiry
    expires_at = session_doc["expires_at"]
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    
    return session_doc["user_id"]


# ============ AUTH ROUTES ============
@api_router.post("/auth/session")
async def create_session(request: Request, response: Response):
    """Exchange session_id for user data and set session cookie"""
    body = await request.json()
    session_id = body.get("session_id")
    
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id required")
    
    # Call Emergent Auth API
    async with httpx.AsyncClient() as client:
        resp = await client.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": session_id}
        )
        if resp.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid session_id")
        
        data = resp.json()
    
    # Check if user exists
    user_doc = await db.users.find_one({"email": data["email"]}, {"_id": 0})
    if not user_doc:
        # Create new user
        user = User(
            email=data["email"],
            name=data["name"],
            picture=data.get("picture")
        )
        await db.users.insert_one(user.model_dump())
        user_id = user.user_id
    else:
        user_id = user_doc["user_id"]
        # Update user info
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"name": data["name"], "picture": data.get("picture")}}
        )
    
    # Create session
    session_token = data["session_token"]
    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    
    session = UserSession(
        user_id=user_id,
        session_token=session_token,
        expires_at=expires_at
    )
    await db.user_sessions.insert_one(session.model_dump())
    
    # Set cookie
    response.set_cookie(
        key="session_token",
        value=session_token,
        httponly=True,
        secure=True,
        samesite="none",
        path="/",
        max_age=7 * 24 * 60 * 60
    )
    
    # Get full user data
    user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    
    return {"user": user_doc}


@api_router.get("/auth/me")
async def get_me(user_id: str = Depends(get_current_user)):
    """Get current user"""
    user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    return user_doc


@api_router.post("/auth/logout")
async def logout(response: Response, user_id: str = Depends(get_current_user)):
    """Logout user"""
    response.delete_cookie(key="session_token", path="/", samesite="none", secure=True)
    return {"message": "Logged out successfully"}


# ============ USER ROUTES ============
@api_router.get("/users/{user_id}")
async def get_user(user_id: str):
    """Get user profile"""
    user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=404, detail="User not found")
    return user_doc


@api_router.patch("/users/me")
async def update_user(update: UserUpdate, user_id: str = Depends(get_current_user)):
    """Update current user profile"""
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    if update_data:
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": update_data}
        )
    user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    return user_doc


# ============ PROJECT ROUTES ============
@api_router.post("/projects")
async def create_project(project_data: ProjectCreate, user_id: str = Depends(get_current_user)):
    """Create new project"""
    project = Project(
        owner_id=user_id,
        **project_data.model_dump()
    )
    
    await db.projects.insert_one(project.model_dump())
    
    # Increment user's projects count
    await db.users.update_one(
        {"user_id": user_id},
        {"$inc": {"projects_count": 1}}
    )
    
    return project


@api_router.get("/projects")
async def get_projects(
    status: Optional[str] = None,
    category: Optional[str] = None,
    tech: Optional[str] = None,
    limit: int = 20,
    skip: int = 0
):
    """Get all public projects with filters"""
    query = {"visibility": ProjectVisibility.PUBLIC.value}
    
    if status:
        query["status"] = status
    if category:
        query["category"] = category
    if tech:
        query["technology_stack"] = tech
    
    projects = await db.projects.find(query, {"_id": 0}).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    return projects


@api_router.get("/projects/{project_id}")
async def get_project(project_id: str):
    """Get project by ID"""
    project_doc = await db.projects.find_one({"project_id": project_id}, {"_id": 0})
    if not project_doc:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Get owner info
    owner_doc = await db.users.find_one({"user_id": project_doc["owner_id"]}, {"_id": 0, "user_id": 1, "name": 1, "picture": 1})
    project_doc["owner"] = owner_doc
    
    return project_doc


@api_router.patch("/projects/{project_id}")
async def update_project(
    project_id: str,
    update_data: ProjectUpdate,
    user_id: str = Depends(get_current_user)
):
    """Update project"""
    # Check ownership
    project_doc = await db.projects.find_one({"project_id": project_id}, {"_id": 0})
    if not project_doc:
        raise HTTPException(status_code=404, detail="Project not found")
    if project_doc["owner_id"] != user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    update_dict["updated_at"] = datetime.now(timezone.utc)
    
    if update_dict:
        await db.projects.update_one(
            {"project_id": project_id},
            {"$set": update_dict}
        )
    
    project_doc = await db.projects.find_one({"project_id": project_id}, {"_id": 0})
    return project_doc


@api_router.delete("/projects/{project_id}")
async def delete_project(project_id: str, user_id: str = Depends(get_current_user)):
    """Delete project"""
    # Check ownership
    project_doc = await db.projects.find_one({"project_id": project_id}, {"_id": 0})
    if not project_doc:
        raise HTTPException(status_code=404, detail="Project not found")
    if project_doc["owner_id"] != user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.projects.delete_one({"project_id": project_id})
    
    # Decrement user's projects count
    await db.users.update_one(
        {"user_id": user_id},
        {"$inc": {"projects_count": -1}}
    )
    
    return {"message": "Project deleted"}


@api_router.get("/users/{user_id}/projects")
async def get_user_projects(user_id: str, current_user_id: str = Depends(get_current_user)):
    """Get user's projects"""
    query = {"owner_id": user_id}
    # If not viewing own profile, only show public projects
    if user_id != current_user_id:
        query["visibility"] = ProjectVisibility.PUBLIC.value
    
    projects = await db.projects.find(query, {"_id": 0}).sort("created_at", -1).to_list(100)
    return projects


# ============ TIMELINE UPDATE ROUTES ============
@api_router.post("/projects/{project_id}/updates")
async def create_update(
    project_id: str,
    update_data: TimelineUpdateCreate,
    user_id: str = Depends(get_current_user)
):
    """Create timeline update"""
    # Check project ownership
    project_doc = await db.projects.find_one({"project_id": project_id}, {"_id": 0})
    if not project_doc:
        raise HTTPException(status_code=404, detail="Project not found")
    if project_doc["owner_id"] != user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    update = TimelineUpdate(
        project_id=project_id,
        author_id=user_id,
        **update_data.model_dump()
    )
    
    await db.timeline_updates.insert_one(update.model_dump())
    
    # Increment project's updates count
    await db.projects.update_one(
        {"project_id": project_id},
        {"$inc": {"updates_count": 1}}
    )
    
    # Generate AI summary asynchronously (non-blocking)
    asyncio.create_task(generate_update_summary(update.update_id, update_data.content))
    
    return update


@api_router.get("/projects/{project_id}/updates")
async def get_project_updates(project_id: str, limit: int = 20, skip: int = 0):
    """Get project timeline updates"""
    updates = await db.timeline_updates.find(
        {"project_id": project_id},
        {"_id": 0}
    ).sort("created_at", -1).skip(skip).limit(limit).to_list(limit)
    return updates


@api_router.get("/updates/{update_id}")
async def get_update(update_id: str):
    """Get single update"""
    update_doc = await db.timeline_updates.find_one({"update_id": update_id}, {"_id": 0})
    if not update_doc:
        raise HTTPException(status_code=404, detail="Update not found")
    return update_doc


# ============ MILESTONE ROUTES ============
@api_router.post("/projects/{project_id}/milestones")
async def create_milestone(
    project_id: str,
    milestone_data: MilestoneCreate,
    user_id: str = Depends(get_current_user)
):
    """Create milestone"""
    # Check project ownership
    project_doc = await db.projects.find_one({"project_id": project_id}, {"_id": 0})
    if not project_doc:
        raise HTTPException(status_code=404, detail="Project not found")
    if project_doc["owner_id"] != user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    milestone = Milestone(
        project_id=project_id,
        **milestone_data.model_dump()
    )
    
    await db.milestones.insert_one(milestone.model_dump())
    return milestone


@api_router.get("/projects/{project_id}/milestones")
async def get_project_milestones(project_id: str):
    """Get project milestones"""
    milestones = await db.milestones.find(
        {"project_id": project_id},
        {"_id": 0}
    ).sort("order", 1).to_list(100)
    return milestones


@api_router.patch("/milestones/{milestone_id}")
async def update_milestone(
    milestone_id: str,
    update_data: MilestoneUpdateModel,
    user_id: str = Depends(get_current_user)
):
    """Update milestone"""
    milestone_doc = await db.milestones.find_one({"milestone_id": milestone_id}, {"_id": 0})
    if not milestone_doc:
        raise HTTPException(status_code=404, detail="Milestone not found")
    
    # Check project ownership
    project_doc = await db.projects.find_one({"project_id": milestone_doc["project_id"]}, {"_id": 0})
    if project_doc["owner_id"] != user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    update_dict = {k: v for k, v in update_data.model_dump().items() if v is not None}
    
    # If status changed to COMPLETED, set completed_date
    if update_dict.get("status") == MilestoneStatus.COMPLETED:
        update_dict["completed_date"] = datetime.now(timezone.utc)
    
    if update_dict:
        await db.milestones.update_one(
            {"milestone_id": milestone_id},
            {"$set": update_dict}
        )
        
        # Recalculate project progress
        await recalculate_project_progress(milestone_doc["project_id"])
    
    milestone_doc = await db.milestones.find_one({"milestone_id": milestone_id}, {"_id": 0})
    return milestone_doc


@api_router.delete("/milestones/{milestone_id}")
async def delete_milestone(milestone_id: str, user_id: str = Depends(get_current_user)):
    """Delete milestone"""
    milestone_doc = await db.milestones.find_one({"milestone_id": milestone_id}, {"_id": 0})
    if not milestone_doc:
        raise HTTPException(status_code=404, detail="Milestone not found")
    
    # Check project ownership
    project_doc = await db.projects.find_one({"project_id": milestone_doc["project_id"]}, {"_id": 0})
    if project_doc["owner_id"] != user_id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    await db.milestones.delete_one({"milestone_id": milestone_id})
    
    # Recalculate project progress
    await recalculate_project_progress(milestone_doc["project_id"])
    
    return {"message": "Milestone deleted"}


# ============ FOLLOW ROUTES ============
@api_router.post("/projects/{project_id}/follow")
async def follow_project(project_id: str, user_id: str = Depends(get_current_user)):
    """Follow a project"""
    # Check if project exists
    project_doc = await db.projects.find_one({"project_id": project_id}, {"_id": 0})
    if not project_doc:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Check if already following
    existing = await db.follows.find_one({"user_id": user_id, "project_id": project_id})
    if existing:
        raise HTTPException(status_code=400, detail="Already following")
    
    follow = Follow(user_id=user_id, project_id=project_id)
    await db.follows.insert_one(follow.model_dump())
    
    # Increment followers count
    await db.projects.update_one(
        {"project_id": project_id},
        {"$inc": {"followers_count": 1}}
    )
    
    # Create notification
    notification = Notification(
        recipient_id=project_doc["owner_id"],
        sender_id=user_id,
        type=NotificationType.FOLLOW,
        entity_type="project",
        entity_id=project_id,
        message=f"started following your project"
    )
    await db.notifications.insert_one(notification.model_dump())
    
    return {"message": "Followed successfully"}


@api_router.delete("/projects/{project_id}/follow")
async def unfollow_project(project_id: str, user_id: str = Depends(get_current_user)):
    """Unfollow a project"""
    result = await db.follows.delete_one({"user_id": user_id, "project_id": project_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=400, detail="Not following")
    
    # Decrement followers count
    await db.projects.update_one(
        {"project_id": project_id},
        {"$inc": {"followers_count": -1}}
    )
    
    return {"message": "Unfollowed successfully"}


@api_router.get("/projects/{project_id}/is-following")
async def check_following(project_id: str, user_id: str = Depends(get_current_user)):
    """Check if user is following a project"""
    existing = await db.follows.find_one({"user_id": user_id, "project_id": project_id})
    return {"is_following": existing is not None}


# ============ BOOKMARK ROUTES ============
@api_router.post("/projects/{project_id}/bookmark")
async def bookmark_project(project_id: str, user_id: str = Depends(get_current_user)):
    """Bookmark a project"""
    # Check if project exists
    project_doc = await db.projects.find_one({"project_id": project_id}, {"_id": 0})
    if not project_doc:
        raise HTTPException(status_code=404, detail="Project not found")
    
    # Check if already bookmarked
    existing = await db.bookmarks.find_one({"user_id": user_id, "project_id": project_id})
    if existing:
        raise HTTPException(status_code=400, detail="Already bookmarked")
    
    bookmark = Bookmark(user_id=user_id, project_id=project_id)
    await db.bookmarks.insert_one(bookmark.model_dump())
    
    # Increment bookmarks count
    await db.projects.update_one(
        {"project_id": project_id},
        {"$inc": {"bookmarks_count": 1}}
    )
    await db.users.update_one(
        {"user_id": user_id},
        {"$inc": {"bookmarks_count": 1}}
    )
    
    return {"message": "Bookmarked successfully"}


@api_router.delete("/projects/{project_id}/bookmark")
async def unbookmark_project(project_id: str, user_id: str = Depends(get_current_user)):
    """Remove bookmark"""
    result = await db.bookmarks.delete_one({"user_id": user_id, "project_id": project_id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=400, detail="Not bookmarked")
    
    # Decrement bookmarks count
    await db.projects.update_one(
        {"project_id": project_id},
        {"$inc": {"bookmarks_count": -1}}
    )
    await db.users.update_one(
        {"user_id": user_id},
        {"$inc": {"bookmarks_count": -1}}
    )
    
    return {"message": "Bookmark removed"}


@api_router.get("/projects/{project_id}/is-bookmarked")
async def check_bookmarked(project_id: str, user_id: str = Depends(get_current_user)):
    """Check if user has bookmarked a project"""
    existing = await db.bookmarks.find_one({"user_id": user_id, "project_id": project_id})
    return {"is_bookmarked": existing is not None}


@api_router.get("/users/me/bookmarks")
async def get_my_bookmarks(user_id: str = Depends(get_current_user)):
    """Get user's bookmarked projects"""
    bookmarks = await db.bookmarks.find({"user_id": user_id}, {"_id": 0}).to_list(100)
    project_ids = [b["project_id"] for b in bookmarks]
    
    if not project_ids:
        return []
    
    projects = await db.projects.find(
        {"project_id": {"$in": project_ids}},
        {"_id": 0}
    ).to_list(100)
    return projects


# ============ NOTIFICATION ROUTES ============
@api_router.get("/notifications")
async def get_notifications(user_id: str = Depends(get_current_user), limit: int = 50):
    """Get user notifications"""
    notifications = await db.notifications.find(
        {"recipient_id": user_id},
        {"_id": 0}
    ).sort("created_at", -1).limit(limit).to_list(limit)
    return notifications


@api_router.patch("/notifications/{notification_id}/read")
async def mark_notification_read(notification_id: str, user_id: str = Depends(get_current_user)):
    """Mark notification as read"""
    await db.notifications.update_one(
        {"notification_id": notification_id, "recipient_id": user_id},
        {"$set": {"read": True, "read_at": datetime.now(timezone.utc)}}
    )
    return {"message": "Marked as read"}


@api_router.post("/notifications/read-all")
async def mark_all_notifications_read(user_id: str = Depends(get_current_user)):
    """Mark all notifications as read"""
    await db.notifications.update_many(
        {"recipient_id": user_id, "read": False},
        {"$set": {"read": True, "read_at": datetime.now(timezone.utc)}}
    )
    return {"message": "All notifications marked as read"}


# ============ AI ROUTES ============
@api_router.post("/ai/project-summary")
async def generate_project_summary(request: Request, user_id: str = Depends(get_current_user)):
    """Generate AI summary for a project"""
    body = await request.json()
    project_description = body.get("description")
    technology_stack = body.get("technology_stack", [])
    
    if not project_description:
        raise HTTPException(status_code=400, detail="Description required")
    
    prompt = f"""
Analyze this project and provide a concise 2-3 sentence summary:

Project Description: {project_description}
Technology Stack: {', '.join(technology_stack)}

Provide only the summary, nothing else.
"""
    
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"summary_{uuid.uuid4().hex[:8]}",
            system_message="You are an AI assistant that analyzes software projects."
        )
        chat.with_model("openai", "gpt-5.2")
        
        msg = UserMessage(text=prompt)
        response_text = await chat.send_message(msg)
        
        return {"summary": response_text}
    except Exception as e:
        logging.error(f"AI summary error: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate summary")


@api_router.post("/ai/roadmap-suggestions")
async def generate_roadmap_suggestions(request: Request, user_id: str = Depends(get_current_user)):
    """Generate AI roadmap suggestions"""
    body = await request.json()
    project_description = body.get("description")
    current_status = body.get("status", "IDEA")
    technology_stack = body.get("technology_stack", [])
    
    if not project_description:
        raise HTTPException(status_code=400, detail="Description required")
    
    prompt = f"""
Project: {project_description}
Current Status: {current_status}
Tech Stack: {', '.join(technology_stack)}

Provide 5 actionable next steps or milestones for this project. Format as a numbered list.
"""
    
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"roadmap_{uuid.uuid4().hex[:8]}",
            system_message="You are an AI assistant that helps developers plan their projects."
        )
        chat.with_model("openai", "gpt-5.2")
        
        msg = UserMessage(text=prompt)
        response_text = await chat.send_message(msg)
        
        # Parse into list
        suggestions = [line.strip() for line in response_text.split('\n') if line.strip() and (line.strip()[0].isdigit() or line.strip().startswith('-'))]
        
        return {"suggestions": suggestions}
    except Exception as e:
        logging.error(f"AI roadmap error: {e}")
        raise HTTPException(status_code=500, detail="Failed to generate roadmap")


# ============ HELPER FUNCTIONS ============
async def generate_update_summary(update_id: str, content: str):
    """Background task to generate AI summary for timeline update"""
    try:
        chat = LlmChat(
            api_key=EMERGENT_LLM_KEY,
            session_id=f"update_{update_id}",
            system_message="You are an AI assistant that summarizes development updates."
        )
        chat.with_model("openai", "gpt-5.2")
        
        prompt = f"Summarize this development update in 1-2 sentences:\n\n{content}"
        msg = UserMessage(text=prompt)
        summary = await chat.send_message(msg)
        
        # Update the timeline update with AI summary
        await db.timeline_updates.update_one(
            {"update_id": update_id},
            {"$set": {"ai_summary": summary}}
        )
    except Exception as e:
        logging.error(f"Failed to generate update summary: {e}")


async def recalculate_project_progress(project_id: str):
    """Recalculate project progress based on completed milestones"""
    milestones = await db.milestones.find({"project_id": project_id}, {"_id": 0}).to_list(100)
    
    if not milestones:
        return
    
    total = len(milestones)
    completed = sum(1 for m in milestones if m["status"] == MilestoneStatus.COMPLETED.value)
    progress = int((completed / total) * 100)
    
    await db.projects.update_one(
        {"project_id": project_id},
        {"$set": {"progress": progress}}
    )


# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

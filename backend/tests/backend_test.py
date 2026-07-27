import json
import os
import subprocess
import time
from pathlib import Path

import pytest
import requests
from dotenv import dotenv_values

frontend_env = dotenv_values("/app/frontend/.env")
base_url = os.environ.get("REACT_APP_BACKEND_URL") or frontend_env.get("REACT_APP_BACKEND_URL")
if not base_url:
    raise RuntimeError("REACT_APP_BACKEND_URL is missing")
BASE_URL = base_url.rstrip("/")


def mongosh(script):
    result = subprocess.run(
        ["mongosh", "--quiet", "--eval", script],
        check=True,
        capture_output=True,
        text=True,
    )
    return result.stdout.strip().splitlines()[-1]


@pytest.fixture(scope="session")
def qa_state():
    """Create isolated owner/viewer sessions and clean all TEST_ records after the run."""
    stamp = str(int(time.time() * 1000))
    owner = f"TEST_owner_{stamp}"
    viewer = f"TEST_viewer_{stamp}"
    owner_token = f"TEST_owner_session_{stamp}"
    viewer_token = f"TEST_viewer_session_{stamp}"
    script = f"""
use('test_database');
db.users.insertMany([
  {{user_id:'{owner}',email:'test_owner_{stamp}@example.com',name:'TEST Owner',projects_count:0,bookmarks_count:0,created_at:new Date(),updated_at:new Date()}},
  {{user_id:'{viewer}',email:'test_viewer_{stamp}@example.com',name:'TEST Viewer',projects_count:0,bookmarks_count:0,created_at:new Date(),updated_at:new Date()}}
]);
db.user_sessions.insertMany([
  {{user_id:'{owner}',session_token:'{owner_token}',expires_at:new Date(Date.now()+86400000),created_at:new Date()}},
  {{user_id:'{viewer}',session_token:'{viewer_token}',expires_at:new Date(Date.now()+86400000),created_at:new Date()}}
]);
print('seeded');
"""
    mongosh(script)
    state = {
        "stamp": stamp,
        "owner": owner,
        "viewer": viewer,
        "owner_token": owner_token,
        "viewer_token": viewer_token,
        "project_ids": [],
    }
    yield state
    cleanup = f"""
use('test_database');
const ids=db.projects.find({{title:/^TEST_/}},{{project_id:1}}).toArray().map(x=>x.project_id);
db.milestones.deleteMany({{project_id:{{$in:ids}}}});
db.timeline_updates.deleteMany({{project_id:{{$in:ids}}}});
db.follows.deleteMany({{$or:[{{project_id:{{$in:ids}}}},{{user_id:/^TEST_/}}]}});
db.bookmarks.deleteMany({{$or:[{{project_id:{{$in:ids}}}},{{user_id:/^TEST_/}}]}});
db.notifications.deleteMany({{$or:[{{recipient_id:/^TEST_/}},{{sender_id:/^TEST_/}}]}});
db.projects.deleteMany({{title:/^TEST_/}});
db.user_sessions.deleteMany({{session_token:/^TEST_/}});
db.users.deleteMany({{user_id:/^TEST_/}});
print('cleaned');
"""
    mongosh(cleanup)


@pytest.fixture(scope="session")
def owner_client(qa_state):
    session = requests.Session()
    session.headers.update({
        "Content-Type": "application/json",
        "Authorization": f"Bearer {qa_state['owner_token']}",
    })
    return session


@pytest.fixture(scope="session")
def viewer_client(qa_state):
    session = requests.Session()
    session.headers.update({
        "Content-Type": "application/json",
        "Authorization": f"Bearer {qa_state['viewer_token']}",
    })
    return session


@pytest.fixture(scope="session")
def project(owner_client, qa_state):
    payload = {
        "title": f"TEST_API_Project_{qa_state['stamp']}",
        "short_description": "TEST API project for regression coverage",
        "full_description": "A detailed test project used to validate ProjectHub API integration.",
        "technology_stack": ["React", "Node.js", "MongoDB"],
        "category": "Web App",
        "status": "IDEA",
        "visibility": "PUBLIC",
        "tags": ["TEST_api"],
    }
    response = owner_client.post(f"{BASE_URL}/api/projects", json=payload, timeout=30)
    assert response.status_code == 200, response.text
    data = response.json()
    assert isinstance(data["project_id"], str) and data["project_id"]
    qa_state["project_ids"].append(data["project_id"])
    get_response = owner_client.get(f"{BASE_URL}/api/projects/{data['project_id']}", timeout=30)
    assert get_response.status_code == 200
    fetched = get_response.json()
    assert fetched["title"] == payload["title"]
    assert fetched["owner_id"] == qa_state["owner"]
    assert "_id" not in fetched
    return data


# Health and authentication endpoint coverage.
def test_health_and_auth_me(owner_client, qa_state):
    health = requests.get(f"{BASE_URL}/api/", timeout=30)
    assert health.status_code == 200
    assert health.json()["service"] == "ProjectHub Backend"

    me = owner_client.get(f"{BASE_URL}/api/auth/me", timeout=30)
    assert me.status_code == 200
    data = me.json()
    assert data["user_id"] == qa_state["owner"]
    assert data["name"] == "TEST Owner"
    assert "_id" not in data

    unauthenticated = requests.get(f"{BASE_URL}/api/auth/me", timeout=30)
    assert unauthenticated.status_code == 401
    assert unauthenticated.json()["message"] == "Not authenticated"


# Project create/read/update/delete, filtering, validation, and authorization coverage.
def test_project_crud_filters_and_authorization(owner_client, viewer_client, project, qa_state):
    project_id = project["project_id"]
    updated_title = f"TEST_API_Updated_{qa_state['stamp']}"
    patch = owner_client.patch(
        f"{BASE_URL}/api/projects/{project_id}",
        json={"title": updated_title, "status": "PLANNING"},
        timeout=30,
    )
    assert patch.status_code == 200, patch.text
    assert patch.json()["title"] == updated_title
    fetched = owner_client.get(f"{BASE_URL}/api/projects/{project_id}", timeout=30).json()
    assert fetched["title"] == updated_title
    assert fetched["status"] == "PLANNING"

    filtered = requests.get(f"{BASE_URL}/api/projects", params={"status": "PLANNING"}, timeout=30)
    assert filtered.status_code == 200
    assert any(item["project_id"] == project_id for item in filtered.json())

    forbidden = viewer_client.patch(
        f"{BASE_URL}/api/projects/{project_id}", json={"title": "TEST_FORBIDDEN"}, timeout=30
    )
    assert forbidden.status_code == 403
    assert forbidden.json()["message"] == "Not authorized"

    invalid = owner_client.post(
        f"{BASE_URL}/api/projects",
        json={"title": "TEST_Invalid", "short_description": "Invalid", "status": "NOT_A_STATUS"},
        timeout=30,
    )
    assert invalid.status_code == 422
    assert invalid.json()["success"] is False

    disposable = owner_client.post(
        f"{BASE_URL}/api/projects",
        json={"title": f"TEST_Delete_{qa_state['stamp']}", "short_description": "Delete me"},
        timeout=30,
    )
    assert disposable.status_code == 200
    disposable_id = disposable.json()["project_id"]
    deleted = owner_client.delete(f"{BASE_URL}/api/projects/{disposable_id}", timeout=30)
    assert deleted.status_code == 200
    assert deleted.json()["message"] == "Project deleted"
    assert requests.get(f"{BASE_URL}/api/projects/{disposable_id}", timeout=30).status_code == 404


# Milestone CRUD and automatic project progress recalculation coverage.
def test_milestone_crud_and_progress(owner_client, viewer_client, project):
    project_id = project["project_id"]
    create = owner_client.post(
        f"{BASE_URL}/api/projects/{project_id}/milestones",
        json={"title": "TEST_API_Milestone", "description": "Complete QA", "order": 0},
        timeout=30,
    )
    assert create.status_code == 200, create.text
    milestone = create.json()
    assert milestone["title"] == "TEST_API_Milestone"
    assert milestone["status"] == "PENDING"
    milestone_id = milestone["milestone_id"]

    listed = requests.get(f"{BASE_URL}/api/projects/{project_id}/milestones", timeout=30)
    assert listed.status_code == 200
    assert any(item["milestone_id"] == milestone_id for item in listed.json())

    forbidden = viewer_client.patch(
        f"{BASE_URL}/api/milestones/{milestone_id}", json={"status": "COMPLETED"}, timeout=30
    )
    assert forbidden.status_code == 403

    completed = owner_client.patch(
        f"{BASE_URL}/api/milestones/{milestone_id}", json={"status": "COMPLETED"}, timeout=30
    )
    assert completed.status_code == 200
    assert completed.json()["status"] == "COMPLETED"
    assert completed.json()["completed_date"] is not None
    fetched_project = requests.get(f"{BASE_URL}/api/projects/{project_id}", timeout=30).json()
    assert fetched_project["progress"] == 100

    deleted = owner_client.delete(f"{BASE_URL}/api/milestones/{milestone_id}", timeout=30)
    assert deleted.status_code == 200
    remaining = requests.get(f"{BASE_URL}/api/projects/{project_id}/milestones", timeout=30).json()
    assert all(item["milestone_id"] != milestone_id for item in remaining)


# Timeline update create/read persistence coverage.
def test_timeline_update_create_and_read(owner_client, viewer_client, project):
    project_id = project["project_id"]
    forbidden = viewer_client.post(
        f"{BASE_URL}/api/projects/{project_id}/updates",
        json={"title": "TEST Forbidden", "content": "Viewer must not post."},
        timeout=30,
    )
    assert forbidden.status_code == 403

    create = owner_client.post(
        f"{BASE_URL}/api/projects/{project_id}/updates",
        json={"title": "TEST_API_Update", "content": "The project API workflow is now tested.", "media": []},
        timeout=30,
    )
    assert create.status_code == 200, create.text
    update = create.json()
    assert update["title"] == "TEST_API_Update"
    update_id = update["update_id"]

    fetched = requests.get(f"{BASE_URL}/api/updates/{update_id}", timeout=30)
    assert fetched.status_code == 200
    assert fetched.json()["content"] == "The project API workflow is now tested."
    listed = requests.get(f"{BASE_URL}/api/projects/{project_id}/updates", timeout=30).json()
    assert any(item["update_id"] == update_id for item in listed)


# Follow and bookmark idempotency/state/count integration coverage.
def test_follow_and_bookmark_workflows(viewer_client, project, qa_state):
    project_id = project["project_id"]
    follow = viewer_client.post(f"{BASE_URL}/api/projects/{project_id}/follow", timeout=30)
    assert follow.status_code == 200
    assert viewer_client.get(f"{BASE_URL}/api/projects/{project_id}/is-following", timeout=30).json()["is_following"] is True
    assert viewer_client.post(f"{BASE_URL}/api/projects/{project_id}/follow", timeout=30).status_code == 400
    assert requests.get(f"{BASE_URL}/api/projects/{project_id}", timeout=30).json()["followers_count"] == 1
    unfollow = viewer_client.delete(f"{BASE_URL}/api/projects/{project_id}/follow", timeout=30)
    assert unfollow.status_code == 200
    assert viewer_client.get(f"{BASE_URL}/api/projects/{project_id}/is-following", timeout=30).json()["is_following"] is False

    bookmark = viewer_client.post(f"{BASE_URL}/api/projects/{project_id}/bookmark", timeout=30)
    assert bookmark.status_code == 200
    assert viewer_client.get(f"{BASE_URL}/api/projects/{project_id}/is-bookmarked", timeout=30).json()["is_bookmarked"] is True
    saved = viewer_client.get(f"{BASE_URL}/api/users/me/bookmarks", timeout=30)
    assert saved.status_code == 200
    assert any(item["project_id"] == project_id for item in saved.json())
    viewer = viewer_client.get(f"{BASE_URL}/api/auth/me", timeout=30).json()
    assert viewer["bookmarks_count"] == 1
    removed = viewer_client.delete(f"{BASE_URL}/api/projects/{project_id}/bookmark", timeout=30)
    assert removed.status_code == 200
    assert viewer_client.get(f"{BASE_URL}/api/projects/{project_id}/is-bookmarked", timeout=30).json()["is_bookmarked"] is False


# Real AI summary and roadmap endpoint coverage.
def test_ai_summary_and_roadmap(owner_client):
    summary = owner_client.post(
        f"{BASE_URL}/api/ai/project-summary",
        json={
            "description": "A collaborative project network where developers document milestones and updates.",
            "technology_stack": ["React", "Node.js"],
        },
        timeout=90,
    )
    assert summary.status_code == 200, summary.text
    assert isinstance(summary.json()["summary"], str) and len(summary.json()["summary"].strip()) > 20

    roadmap = owner_client.post(
        f"{BASE_URL}/api/ai/roadmap-suggestions",
        json={
            "description": "A collaborative project network where developers document milestones and updates.",
            "status": "PLANNING",
            "technology_stack": ["React", "Node.js"],
        },
        timeout=90,
    )
    assert roadmap.status_code == 200, roadmap.text
    suggestions = roadmap.json()["suggestions"]
    assert isinstance(suggestions, list) and len(suggestions) >= 1
    assert all(isinstance(item, str) and item.strip() for item in suggestions)


# Logout must invalidate the server-side session, not only clear the browser cookie.
def test_logout_invalidates_session(owner_client):
    logout = owner_client.post(f"{BASE_URL}/api/auth/logout", timeout=30)
    assert logout.status_code == 200
    assert logout.json()["message"] == "Logged out successfully"
    after_logout = owner_client.get(f"{BASE_URL}/api/auth/me", timeout=30)
    assert after_logout.status_code == 401, "Bearer session remains valid after logout"

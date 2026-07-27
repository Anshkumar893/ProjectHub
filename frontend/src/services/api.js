import axios from 'axios';

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API_BASE = `${BACKEND_URL}/api`;

const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Auth Service
export const authService = {
  createSession: async (sessionId) => {
    const response = await api.post('/auth/session', { session_id: sessionId });
    return response.data;
  },

  getMe: async () => {
    const response = await api.get('/auth/me');
    return response.data;
  },

  logout: async () => {
    const response = await api.post('/auth/logout');
    return response.data;
  },
};

// User Service
export const userService = {
  getUser: async (userId) => {
    const response = await api.get(`/users/${userId}`);
    return response.data;
  },

  updateProfile: async (data) => {
    const response = await api.patch('/users/me', data);
    return response.data;
  },

  getUserProjects: async (userId) => {
    const response = await api.get(`/users/${userId}/projects`);
    return response.data;
  },
};

// Project Service
export const projectService = {
  createProject: async (data) => {
    const response = await api.post('/projects', data);
    return response.data;
  },

  getProjects: async (filters = {}) => {
    const response = await api.get('/projects', { params: filters });
    return response.data;
  },

  getProject: async (projectId) => {
    const response = await api.get(`/projects/${projectId}`);
    return response.data;
  },

  updateProject: async (projectId, data) => {
    const response = await api.patch(`/projects/${projectId}`, data);
    return response.data;
  },

  deleteProject: async (projectId) => {
    const response = await api.delete(`/projects/${projectId}`);
    return response.data;
  },

  followProject: async (projectId) => {
    const response = await api.post(`/projects/${projectId}/follow`);
    return response.data;
  },

  unfollowProject: async (projectId) => {
    const response = await api.delete(`/projects/${projectId}/follow`);
    return response.data;
  },

  checkFollowing: async (projectId) => {
    const response = await api.get(`/projects/${projectId}/is-following`);
    return response.data;
  },

  bookmarkProject: async (projectId) => {
    const response = await api.post(`/projects/${projectId}/bookmark`);
    return response.data;
  },

  unbookmarkProject: async (projectId) => {
    const response = await api.delete(`/projects/${projectId}/bookmark`);
    return response.data;
  },

  checkBookmarked: async (projectId) => {
    const response = await api.get(`/projects/${projectId}/is-bookmarked`);
    return response.data;
  },

  getMyBookmarks: async () => {
    const response = await api.get('/users/me/bookmarks');
    return response.data;
  },
};

// Timeline Update Service
export const updateService = {
  createUpdate: async (projectId, data) => {
    const response = await api.post(`/projects/${projectId}/updates`, data);
    return response.data;
  },

  getProjectUpdates: async (projectId, limit = 20, skip = 0) => {
    const response = await api.get(`/projects/${projectId}/updates`, {
      params: { limit, skip },
    });
    return response.data;
  },

  getUpdate: async (updateId) => {
    const response = await api.get(`/updates/${updateId}`);
    return response.data;
  },
};

// Milestone Service
export const milestoneService = {
  createMilestone: async (projectId, data) => {
    const response = await api.post(`/projects/${projectId}/milestones`, data);
    return response.data;
  },

  getProjectMilestones: async (projectId) => {
    const response = await api.get(`/projects/${projectId}/milestones`);
    return response.data;
  },

  updateMilestone: async (milestoneId, data) => {
    const response = await api.patch(`/milestones/${milestoneId}`, data);
    return response.data;
  },

  deleteMilestone: async (milestoneId) => {
    const response = await api.delete(`/milestones/${milestoneId}`);
    return response.data;
  },
};

// Notification Service
export const notificationService = {
  getNotifications: async (limit = 50) => {
    const response = await api.get('/notifications', { params: { limit } });
    return response.data;
  },

  markAsRead: async (notificationId) => {
    const response = await api.patch(`/notifications/${notificationId}/read`);
    return response.data;
  },

  markAllAsRead: async () => {
    const response = await api.post('/notifications/read-all');
    return response.data;
  },
};

// AI Service
export const aiService = {
  generateProjectSummary: async (description, technologyStack) => {
    const response = await api.post('/ai/project-summary', {
      description,
      technology_stack: technologyStack,
    });
    return response.data;
  },

  generateRoadmap: async (description, status, technologyStack) => {
    const response = await api.post('/ai/roadmap-suggestions', {
      description,
      status,
      technology_stack: technologyStack,
    });
    return response.data;
  },
};

export default api;

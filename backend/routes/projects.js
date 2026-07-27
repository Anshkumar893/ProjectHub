import express from 'express';
import Project, { PROJECT_STATUSES } from '../models/Project.js';
import User from '../models/User.js';
import Follow from '../models/Follow.js';
import Bookmark from '../models/Bookmark.js';
import Notification from '../models/Notification.js';
import Milestone from '../models/Milestone.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * Helper: Recalculate project progress based on milestones
 */
async function recalculateProjectProgress(projectId) {
  const milestones = await Milestone.find({ project_id: projectId }).lean();
  if (milestones.length === 0) return;

  const completed = milestones.filter((m) => m.status === 'COMPLETED').length;
  const progress = Math.floor((completed / milestones.length) * 100);

  await Project.updateOne({ project_id: projectId }, { $set: { progress } });
}

export { recalculateProjectProgress };

/**
 * POST /api/projects
 * Create new project
 */
router.post('/', requireAuth, async (req, res) => {
  try {
    const projectData = { ...req.body, owner_id: req.userId };
    const project = await Project.create(projectData);

    await User.updateOne({ user_id: req.userId }, { $inc: { projects_count: 1 } });

    const result = project.toJSON();
    return res.json(result);
  } catch (error) {
    console.error('Create project error:', error);
    if (error.name === 'ValidationError') {
      return res.status(422).json({ success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: 'Failed to create project' });
  }
});

/**
 * GET /api/projects
 * Get all public projects with filters
 */
router.get('/', async (req, res) => {
  try {
    const { status, category, tech, limit = 20, skip = 0 } = req.query;
    const query = { visibility: 'PUBLIC' };

    if (status) query.status = status;
    if (category) query.category = category;
    if (tech) query.technology_stack = tech;

    const projects = await Project.find(query)
      .sort({ created_at: -1 })
      .skip(parseInt(skip))
      .limit(parseInt(limit))
      .lean();

    const cleaned = projects.map((p) => {
      delete p._id;
      delete p.__v;
      return p;
    });
    return res.json(cleaned);
  } catch (error) {
    console.error('Get projects error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch projects' });
  }
});

/**
 * GET /api/projects/:projectId
 * Get project by ID with owner info
 */
router.get('/:projectId', async (req, res) => {
  try {
    const project = await Project.findOne({ project_id: req.params.projectId }).lean();
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }

    // Get owner info
    const owner = await User.findOne({ user_id: project.owner_id })
      .select('user_id name picture')
      .lean();

    delete project._id;
    delete project.__v;

    if (owner) {
      delete owner._id;
      delete owner.__v;
      project.owner = owner;
    }

    return res.json(project);
  } catch (error) {
    console.error('Get project error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch project' });
  }
});

/**
 * PATCH /api/projects/:projectId
 * Update project (owner only)
 */
router.patch('/:projectId', requireAuth, async (req, res) => {
  try {
    const project = await Project.findOne({ project_id: req.params.projectId }).lean();
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }
    if (project.owner_id !== req.userId) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const allowedFields = [
      'title', 'short_description', 'full_description', 'cover_image',
      'repository_url', 'demo_url', 'technology_stack', 'category',
      'visibility', 'status', 'tags',
    ];

    const updateData = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) updateData[field] = req.body[field];
    }

    if (Object.keys(updateData).length > 0) {
      await Project.updateOne({ project_id: req.params.projectId }, { $set: updateData });
    }

    const updated = await Project.findOne({ project_id: req.params.projectId }).lean();
    delete updated._id;
    delete updated.__v;
    return res.json(updated);
  } catch (error) {
    console.error('Update project error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update project' });
  }
});

/**
 * DELETE /api/projects/:projectId
 * Delete project (owner only)
 */
router.delete('/:projectId', requireAuth, async (req, res) => {
  try {
    const project = await Project.findOne({ project_id: req.params.projectId }).lean();
    if (!project) {
      return res.status(404).json({ success: false, message: 'Project not found' });
    }
    if (project.owner_id !== req.userId) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    await Project.deleteOne({ project_id: req.params.projectId });
    await User.updateOne({ user_id: req.userId }, { $inc: { projects_count: -1 } });

    return res.json({ message: 'Project deleted' });
  } catch (error) {
    console.error('Delete project error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete project' });
  }
});

// ============ FOLLOW ============

router.post('/:projectId/follow', requireAuth, async (req, res) => {
  try {
    const project = await Project.findOne({ project_id: req.params.projectId }).lean();
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    const existing = await Follow.findOne({ user_id: req.userId, project_id: req.params.projectId });
    if (existing) return res.status(400).json({ success: false, message: 'Already following' });

    await Follow.create({ user_id: req.userId, project_id: req.params.projectId });
    await Project.updateOne({ project_id: req.params.projectId }, { $inc: { followers_count: 1 } });

    // Create notification
    await Notification.create({
      recipient_id: project.owner_id,
      sender_id: req.userId,
      type: 'FOLLOW',
      entity_type: 'project',
      entity_id: req.params.projectId,
      message: 'started following your project',
    });

    return res.json({ message: 'Followed successfully' });
  } catch (error) {
    console.error('Follow error:', error);
    return res.status(500).json({ success: false, message: 'Failed to follow' });
  }
});

router.delete('/:projectId/follow', requireAuth, async (req, res) => {
  try {
    const result = await Follow.deleteOne({ user_id: req.userId, project_id: req.params.projectId });
    if (result.deletedCount === 0) {
      return res.status(400).json({ success: false, message: 'Not following' });
    }
    await Project.updateOne({ project_id: req.params.projectId }, { $inc: { followers_count: -1 } });
    return res.json({ message: 'Unfollowed successfully' });
  } catch (error) {
    console.error('Unfollow error:', error);
    return res.status(500).json({ success: false, message: 'Failed to unfollow' });
  }
});

router.get('/:projectId/is-following', requireAuth, async (req, res) => {
  try {
    const existing = await Follow.findOne({ user_id: req.userId, project_id: req.params.projectId });
    return res.json({ is_following: existing !== null });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Check failed' });
  }
});

// ============ BOOKMARK ============

router.post('/:projectId/bookmark', requireAuth, async (req, res) => {
  try {
    const project = await Project.findOne({ project_id: req.params.projectId }).lean();
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });

    const existing = await Bookmark.findOne({ user_id: req.userId, project_id: req.params.projectId });
    if (existing) return res.status(400).json({ success: false, message: 'Already bookmarked' });

    await Bookmark.create({ user_id: req.userId, project_id: req.params.projectId });
    await Project.updateOne({ project_id: req.params.projectId }, { $inc: { bookmarks_count: 1 } });
    await User.updateOne({ user_id: req.userId }, { $inc: { bookmarks_count: 1 } });

    return res.json({ message: 'Bookmarked successfully' });
  } catch (error) {
    console.error('Bookmark error:', error);
    return res.status(500).json({ success: false, message: 'Failed to bookmark' });
  }
});

router.delete('/:projectId/bookmark', requireAuth, async (req, res) => {
  try {
    const result = await Bookmark.deleteOne({ user_id: req.userId, project_id: req.params.projectId });
    if (result.deletedCount === 0) {
      return res.status(400).json({ success: false, message: 'Not bookmarked' });
    }
    await Project.updateOne({ project_id: req.params.projectId }, { $inc: { bookmarks_count: -1 } });
    await User.updateOne({ user_id: req.userId }, { $inc: { bookmarks_count: -1 } });
    return res.json({ message: 'Bookmark removed' });
  } catch (error) {
    console.error('Unbookmark error:', error);
    return res.status(500).json({ success: false, message: 'Failed to unbookmark' });
  }
});

router.get('/:projectId/is-bookmarked', requireAuth, async (req, res) => {
  try {
    const existing = await Bookmark.findOne({ user_id: req.userId, project_id: req.params.projectId });
    return res.json({ is_bookmarked: existing !== null });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Check failed' });
  }
});

export default router;

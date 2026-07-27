import express from 'express';
import User from '../models/User.js';
import Project from '../models/Project.js';
import Bookmark from '../models/Bookmark.js';
import { requireAuth, optionalAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/users/me/bookmarks
 * Get current user's bookmarked projects
 */
router.get('/me/bookmarks', requireAuth, async (req, res) => {
  try {
    const bookmarks = await Bookmark.find({ user_id: req.userId }).lean();
    const projectIds = bookmarks.map((b) => b.project_id);

    if (projectIds.length === 0) {
      return res.json([]);
    }

    const projects = await Project.find({ project_id: { $in: projectIds } }).lean();
    const cleaned = projects.map((p) => {
      delete p._id;
      delete p.__v;
      return p;
    });
    return res.json(cleaned);
  } catch (error) {
    console.error('Get bookmarks error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch bookmarks' });
  }
});

/**
 * PATCH /api/users/me
 * Update current user profile
 */
router.patch('/me', requireAuth, async (req, res) => {
  try {
    const allowedFields = ['name', 'bio', 'headline', 'location', 'website', 'github', 'skills', 'experience_level'];
    const updateData = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) updateData[field] = req.body[field];
    }

    if (Object.keys(updateData).length > 0) {
      await User.updateOne({ user_id: req.userId }, { $set: updateData });
    }

    const user = await User.findOne({ user_id: req.userId }).lean();
    delete user._id;
    delete user.__v;
    return res.json(user);
  } catch (error) {
    console.error('Update profile error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update profile' });
  }
});

/**
 * GET /api/users/:userId
 * Get user profile
 */
router.get('/:userId', async (req, res) => {
  try {
    const user = await User.findOne({ user_id: req.params.userId }).lean();
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    delete user._id;
    delete user.__v;
    return res.json(user);
  } catch (error) {
    console.error('Get user error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch user' });
  }
});

/**
 * GET /api/users/:userId/projects
 * Get user's projects
 */
router.get('/:userId/projects', optionalAuth, async (req, res) => {
  try {
    const query = { owner_id: req.params.userId };
    // If not viewing own profile, only show public projects
    if (req.params.userId !== req.userId) {
      query.visibility = 'PUBLIC';
    }

    const projects = await Project.find(query).sort({ created_at: -1 }).limit(100).lean();
    const cleaned = projects.map((p) => {
      delete p._id;
      delete p.__v;
      return p;
    });
    return res.json(cleaned);
  } catch (error) {
    console.error('Get user projects error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch projects' });
  }
});

export default router;

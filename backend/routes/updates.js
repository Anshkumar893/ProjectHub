import express from 'express';
import TimelineUpdate from '../models/TimelineUpdate.js';
import Project from '../models/Project.js';
import { requireAuth } from '../middleware/auth.js';
import { summarizeUpdate } from '../services/aiService.js';

const router = express.Router();

/**
 * POST /api/projects/:projectId/updates
 * Create timeline update (owner only)
 */
router.post('/projects/:projectId/updates', requireAuth, async (req, res) => {
  try {
    const project = await Project.findOne({ project_id: req.params.projectId }).lean();
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });
    if (project.owner_id !== req.userId) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const update = await TimelineUpdate.create({
      project_id: req.params.projectId,
      author_id: req.userId,
      title: req.body.title,
      content: req.body.content,
      media: req.body.media || [],
    });

    await Project.updateOne({ project_id: req.params.projectId }, { $inc: { updates_count: 1 } });

    // Generate AI summary asynchronously (non-blocking)
    summarizeUpdate(req.body.content)
      .then((summary) => TimelineUpdate.updateOne({ update_id: update.update_id }, { $set: { ai_summary: summary } }))
      .catch((err) => console.error('AI summary failed for update:', update.update_id, err.message));

    return res.json(update.toJSON());
  } catch (error) {
    console.error('Create update error:', error);
    if (error.name === 'ValidationError') {
      return res.status(422).json({ success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: 'Failed to create update' });
  }
});

/**
 * GET /api/projects/:projectId/updates
 * Get project timeline updates
 */
router.get('/projects/:projectId/updates', async (req, res) => {
  try {
    const { limit = 20, skip = 0 } = req.query;
    const updates = await TimelineUpdate.find({ project_id: req.params.projectId })
      .sort({ created_at: -1 })
      .skip(parseInt(skip))
      .limit(parseInt(limit))
      .lean();
    const cleaned = updates.map((u) => {
      delete u._id;
      delete u.__v;
      return u;
    });
    return res.json(cleaned);
  } catch (error) {
    console.error('Get updates error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch updates' });
  }
});

/**
 * GET /api/updates/:updateId
 */
router.get('/updates/:updateId', async (req, res) => {
  try {
    const update = await TimelineUpdate.findOne({ update_id: req.params.updateId }).lean();
    if (!update) return res.status(404).json({ success: false, message: 'Update not found' });
    delete update._id;
    delete update.__v;
    return res.json(update);
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to fetch update' });
  }
});

export default router;

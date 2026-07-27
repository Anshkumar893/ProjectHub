import express from 'express';
import Milestone from '../models/Milestone.js';
import Project from '../models/Project.js';
import { requireAuth } from '../middleware/auth.js';
import { recalculateProjectProgress } from './projects.js';

const router = express.Router();

/**
 * POST /api/projects/:projectId/milestones
 * Create milestone (owner only)
 */
router.post('/projects/:projectId/milestones', requireAuth, async (req, res) => {
  try {
    const project = await Project.findOne({ project_id: req.params.projectId }).lean();
    if (!project) return res.status(404).json({ success: false, message: 'Project not found' });
    if (project.owner_id !== req.userId) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const milestone = await Milestone.create({
      project_id: req.params.projectId,
      title: req.body.title,
      description: req.body.description || null,
      order: req.body.order || 0,
      estimated_date: req.body.estimated_date || null,
    });

    return res.json(milestone.toJSON());
  } catch (error) {
    console.error('Create milestone error:', error);
    if (error.name === 'ValidationError') {
      return res.status(422).json({ success: false, message: error.message });
    }
    return res.status(500).json({ success: false, message: 'Failed to create milestone' });
  }
});

/**
 * GET /api/projects/:projectId/milestones
 * Get project milestones
 */
router.get('/projects/:projectId/milestones', async (req, res) => {
  try {
    const milestones = await Milestone.find({ project_id: req.params.projectId })
      .sort({ order: 1 })
      .lean();
    const cleaned = milestones.map((m) => {
      delete m._id;
      delete m.__v;
      return m;
    });
    return res.json(cleaned);
  } catch (error) {
    console.error('Get milestones error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch milestones' });
  }
});

/**
 * PATCH /api/milestones/:milestoneId
 * Update milestone (project owner only)
 */
router.patch('/milestones/:milestoneId', requireAuth, async (req, res) => {
  try {
    const milestone = await Milestone.findOne({ milestone_id: req.params.milestoneId }).lean();
    if (!milestone) return res.status(404).json({ success: false, message: 'Milestone not found' });

    const project = await Project.findOne({ project_id: milestone.project_id }).lean();
    if (project.owner_id !== req.userId) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    const allowedFields = ['title', 'description', 'status', 'order', 'estimated_date'];
    const updateData = {};
    for (const field of allowedFields) {
      if (req.body[field] !== undefined) updateData[field] = req.body[field];
    }

    // If completed, set completed_date
    if (updateData.status === 'COMPLETED') {
      updateData.completed_date = new Date();
    }

    if (Object.keys(updateData).length > 0) {
      await Milestone.updateOne({ milestone_id: req.params.milestoneId }, { $set: updateData });
      await recalculateProjectProgress(milestone.project_id);
    }

    const updated = await Milestone.findOne({ milestone_id: req.params.milestoneId }).lean();
    delete updated._id;
    delete updated.__v;
    return res.json(updated);
  } catch (error) {
    console.error('Update milestone error:', error);
    return res.status(500).json({ success: false, message: 'Failed to update milestone' });
  }
});

/**
 * DELETE /api/milestones/:milestoneId
 */
router.delete('/milestones/:milestoneId', requireAuth, async (req, res) => {
  try {
    const milestone = await Milestone.findOne({ milestone_id: req.params.milestoneId }).lean();
    if (!milestone) return res.status(404).json({ success: false, message: 'Milestone not found' });

    const project = await Project.findOne({ project_id: milestone.project_id }).lean();
    if (project.owner_id !== req.userId) {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }

    await Milestone.deleteOne({ milestone_id: req.params.milestoneId });
    await recalculateProjectProgress(milestone.project_id);

    return res.json({ message: 'Milestone deleted' });
  } catch (error) {
    console.error('Delete milestone error:', error);
    return res.status(500).json({ success: false, message: 'Failed to delete milestone' });
  }
});

export default router;

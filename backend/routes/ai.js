import express from 'express';
import { requireAuth } from '../middleware/auth.js';
import { generateProjectSummary, generateRoadmapSuggestions } from '../services/aiService.js';

const router = express.Router();

/**
 * POST /api/ai/project-summary
 */
router.post('/project-summary', requireAuth, async (req, res) => {
  try {
    const { description, technology_stack = [] } = req.body;
    if (!description) {
      return res.status(400).json({ success: false, message: 'Description required' });
    }

    const summary = await generateProjectSummary(description, technology_stack);
    return res.json({ summary });
  } catch (error) {
    console.error('AI summary error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to generate summary' });
  }
});

/**
 * POST /api/ai/roadmap-suggestions
 */
router.post('/roadmap-suggestions', requireAuth, async (req, res) => {
  try {
    const { description, status = 'IDEA', technology_stack = [] } = req.body;
    if (!description) {
      return res.status(400).json({ success: false, message: 'Description required' });
    }

    const suggestions = await generateRoadmapSuggestions(description, status, technology_stack);
    return res.json({ suggestions });
  } catch (error) {
    console.error('AI roadmap error:', error.message);
    return res.status(500).json({ success: false, message: 'Failed to generate roadmap' });
  }
});

export default router;

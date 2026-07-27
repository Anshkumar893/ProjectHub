import express from 'express';
import Notification from '../models/Notification.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/notifications
 * Get user notifications
 */
router.get('/', requireAuth, async (req, res) => {
  try {
    const limit = parseInt(req.query.limit) || 50;
    const notifications = await Notification.find({ recipient_id: req.userId })
      .sort({ created_at: -1 })
      .limit(limit)
      .lean();
    const cleaned = notifications.map((n) => {
      delete n._id;
      delete n.__v;
      return n;
    });
    return res.json(cleaned);
  } catch (error) {
    console.error('Get notifications error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch notifications' });
  }
});

/**
 * PATCH /api/notifications/:notificationId/read
 */
router.patch('/:notificationId/read', requireAuth, async (req, res) => {
  try {
    await Notification.updateOne(
      { notification_id: req.params.notificationId, recipient_id: req.userId },
      { $set: { read: true, read_at: new Date() } }
    );
    return res.json({ message: 'Marked as read' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to mark as read' });
  }
});

/**
 * POST /api/notifications/read-all
 */
router.post('/read-all', requireAuth, async (req, res) => {
  try {
    await Notification.updateMany(
      { recipient_id: req.userId, read: false },
      { $set: { read: true, read_at: new Date() } }
    );
    return res.json({ message: 'All notifications marked as read' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Failed to mark all as read' });
  }
});

export default router;

import express from 'express';
import axios from 'axios';
import User from '../models/User.js';
import UserSession from '../models/UserSession.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

/**
 * POST /api/auth/session
 * Exchange session_id for user data and set session cookie
 */
router.post('/session', async (req, res) => {
  try {
    const { session_id } = req.body;

    if (!session_id) {
      return res.status(400).json({ success: false, message: 'session_id required' });
    }

    // Call Emergent Auth API
    const authResponse = await axios.get(
      'https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data',
      {
        headers: { 'X-Session-ID': session_id },
        timeout: 10000,
      }
    );

    const data = authResponse.data;

    // Find or create user
    let user = await User.findOne({ email: data.email }).lean();
    if (!user) {
      user = await User.create({
        email: data.email,
        name: data.name,
        picture: data.picture || null,
      });
      user = user.toJSON();
    } else {
      // Update user info
      await User.updateOne(
        { user_id: user.user_id },
        { $set: { name: data.name, picture: data.picture || null } }
      );
    }

    // Create session
    const sessionToken = data.session_token;
    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    await UserSession.create({
      user_id: user.user_id,
      session_token: sessionToken,
      expires_at: expiresAt,
    });

    // Set cookie
    res.cookie('session_token', sessionToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'none',
      path: '/',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    // Get fresh user data
    const freshUser = await User.findOne({ user_id: user.user_id }).lean();
    delete freshUser._id;
    delete freshUser.__v;

    return res.json({ user: freshUser });
  } catch (error) {
    console.error('Session creation error:', error.response?.data || error.message);
    if (error.response?.status === 401 || error.response?.status === 400) {
      return res.status(401).json({ success: false, message: 'Invalid session_id' });
    }
    return res.status(500).json({ success: false, message: 'Failed to create session' });
  }
});

/**
 * GET /api/auth/me
 * Get current user
 */
router.get('/me', requireAuth, async (req, res) => {
  try {
    const user = await User.findOne({ user_id: req.userId }).lean();
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    delete user._id;
    delete user.__v;
    return res.json(user);
  } catch (error) {
    console.error('Get me error:', error);
    return res.status(500).json({ success: false, message: 'Failed to fetch user' });
  }
});

/**
 * POST /api/auth/logout
 * Logout user - delete session from DB and clear cookie
 */
router.post('/logout', requireAuth, async (req, res) => {
  try {
    // Extract session token to delete the specific session
    let sessionToken = null;
    if (req.cookies?.session_token) {
      sessionToken = req.cookies.session_token;
    } else if (req.headers.authorization?.startsWith('Bearer ')) {
      sessionToken = req.headers.authorization.replace('Bearer ', '');
    }

    if (sessionToken) {
      await UserSession.deleteOne({ session_token: sessionToken });
    }

    res.clearCookie('session_token', {
      path: '/',
      sameSite: 'none',
      secure: true,
    });
    return res.json({ message: 'Logged out successfully' });
  } catch (error) {
    return res.status(500).json({ success: false, message: 'Logout failed' });
  }
});

export default router;

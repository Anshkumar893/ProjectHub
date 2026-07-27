import UserSession from '../models/UserSession.js';

/**
 * Auth middleware - extracts session_token from cookies or Authorization header
 * Attaches req.userId if authenticated, else responds with 401
 */
export const requireAuth = async (req, res, next) => {
  try {
    let sessionToken = null;

    // Check cookie first
    if (req.cookies?.session_token) {
      sessionToken = req.cookies.session_token;
    }
    // Fallback to Authorization header
    else if (req.headers.authorization?.startsWith('Bearer ')) {
      sessionToken = req.headers.authorization.replace('Bearer ', '');
    }

    if (!sessionToken) {
      return res.status(401).json({ success: false, message: 'Not authenticated' });
    }

    const session = await UserSession.findOne({ session_token: sessionToken }).lean();
    if (!session) {
      return res.status(401).json({ success: false, message: 'Invalid session' });
    }

    // Check expiry
    const expiresAt = new Date(session.expires_at);
    if (expiresAt < new Date()) {
      return res.status(401).json({ success: false, message: 'Session expired' });
    }

    req.userId = session.user_id;
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    return res.status(500).json({ success: false, message: 'Auth check failed' });
  }
};

/**
 * Optional auth - attaches req.userId if authenticated, but doesn't block if not
 */
export const optionalAuth = async (req, res, next) => {
  try {
    let sessionToken = null;

    if (req.cookies?.session_token) {
      sessionToken = req.cookies.session_token;
    } else if (req.headers.authorization?.startsWith('Bearer ')) {
      sessionToken = req.headers.authorization.replace('Bearer ', '');
    }

    if (sessionToken) {
      const session = await UserSession.findOne({ session_token: sessionToken }).lean();
      if (session && new Date(session.expires_at) >= new Date()) {
        req.userId = session.user_id;
      }
    }

    next();
  } catch (error) {
    next();
  }
};

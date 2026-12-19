import jwt from 'jsonwebtoken';
import User from '../models/User.js';

/**
 * Verifies the HS256 JWT stored strictly in the HTTP-only `token` cookie.
 * Attaches the authenticated user (without `passwordHash`) to `req.user`.
 */
export async function verifyToken(req, res, next) {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({
        success: false,
        message: 'Authentication required',
      });
    }

    const secret = process.env.JWT_SECRET;
    if (!secret) {
      return res.status(500).json({
        success: false,
        message: 'Server authentication configuration is incomplete',
      });
    }

    const decoded = jwt.verify(token, secret, { algorithms: ['HS256'] });
    const user = await User.findById(decoded.sub).select('-passwordHash').lean();

    if (!user) {
      return res.status(401).json({
        success: false,
        message: 'Invalid or expired session',
      });
    }

    req.user = user;
    return next();
  } catch (error) {
    if (error?.name === 'TokenExpiredError') {
      return res.status(401).json({
        success: false,
        message: 'Authentication token expired',
      });
    }

    return res.status(401).json({
      success: false,
      message: 'Invalid authentication token',
    });
  }
}

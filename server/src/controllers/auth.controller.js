import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import { OAuth2Client } from 'google-auth-library';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';

const SALT_ROUNDS = 10;
const TOKEN_COOKIE_NAME = 'token';
const OAUTH_STATE_COOKIE_NAME = 'oauth_state';
const TOKEN_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;
const OAUTH_STATE_MAX_AGE_MS = 10 * 60 * 1000;

function isCrossSiteProduction() {
  return process.env.NODE_ENV === 'production' || Boolean(process.env.VERCEL);
}

function getCookieOptions(maxAge = TOKEN_MAX_AGE_MS) {
  const isProd = isCrossSiteProduction();
  return {
    httpOnly: true,
    sameSite: isProd ? 'none' : 'lax',
    secure: isProd,
    path: '/',
    maxAge,
  };
}

function getClientUrl() {
  const fallback = isCrossSiteProduction()
    ? 'https://campus-hire-ai-five.vercel.app'
    : 'http://localhost:5173';
  return (process.env.CLIENT_URL || fallback).split(',')[0].trim().replace(/\/$/, '');
}

function getGoogleOAuthClient() {
  const clientId = process.env.GOOGLE_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET;
  const defaultRedirect = isCrossSiteProduction()
    ? 'https://campus-hire-ai-epa3.vercel.app/api/auth/google/callback'
    : `http://localhost:${process.env.PORT || 5000}/api/auth/google/callback`;
  const redirectUri =
    process.env.GOOGLE_REDIRECT_URI ||
    process.env.GOOGLE_CALLBACK_URL ||
    defaultRedirect;

  if (!clientId || !clientSecret) {
    return null;
  }

  return new OAuth2Client(clientId, clientSecret, redirectUri);
}

function signAuthToken(user) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    const err = new Error('JWT_SECRET is not configured');
    err.statusCode = 500;
    throw err;
  }

  return jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
    },
    secret,
    {
      algorithm: 'HS256',
      expiresIn: process.env.JWT_EXPIRES_IN || '7d',
    }
  );
}

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    authProvider: user.authProvider || 'local',
    emailVerified: Boolean(user.emailVerified),
    avatar: user.avatar || '',
    createdAt: user.createdAt,
  };
}

export async function register(req, res, next) {
  try {
    const { name, email, password } = req.body;

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists',
      });
    }

    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: 'student',
      authProvider: 'local',
    });

    const token = signAuthToken(user);
    res.cookie(TOKEN_COOKIE_NAME, token, getCookieOptions());

    return res.status(201).json({
      success: true,
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select('+passwordHash');
    if (!user || !user.passwordHash) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const isMatch = await bcrypt.compare(password, user.passwordHash);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password',
      });
    }

    const token = signAuthToken(user);
    res.cookie(TOKEN_COOKIE_NAME, token, getCookieOptions());

    return res.status(200).json({
      success: true,
      user: sanitizeUser(user),
    });
  } catch (error) {
    return next(error);
  }
}

export function logout(req, res) {
  const { maxAge: _maxAge, ...clearOptions } = getCookieOptions();
  res.clearCookie(TOKEN_COOKIE_NAME, clearOptions);

  return res.status(200).json({
    success: true,
    message: 'Logged out successfully',
  });
}

export function getMe(req, res) {
  return res.status(200).json({
    success: true,
    user: sanitizeUser(req.user),
  });
}

/**
 * Initiates Google OAuth 2.0 Authorization Code flow with a CSRF state cookie.
 */
export function googleAuthRedirect(req, res) {
  const oauthClient = getGoogleOAuthClient();
  const clientUrl = getClientUrl();

  if (!oauthClient) {
    return res.redirect(`${clientUrl}/login?error=oauth_not_configured`);
  }

  const state = crypto.randomBytes(32).toString('hex');
  res.cookie(OAUTH_STATE_COOKIE_NAME, state, getCookieOptions(OAUTH_STATE_MAX_AGE_MS));

  const authorizeUrl = oauthClient.generateAuthUrl({
    access_type: 'offline',
    scope: ['openid', 'email', 'profile'],
    state,
    prompt: 'select_account',
  });

  return res.redirect(authorizeUrl);
}

/**
 * Handles Google OAuth 2.0 callback, verifies state + id_token, and issues HTTP-only JWT cookie.
 */
export function createGoogleAuthCallback(clientFactory = getGoogleOAuthClient) {
  return async (req, res) => {
    const clientUrl = getClientUrl();
    const { maxAge: _maxAge, ...clearStateOptions } = getCookieOptions(OAUTH_STATE_MAX_AGE_MS);

    try {
      const { code, state, error: oauthError } = req.query;
      const expectedState = req.cookies?.[OAUTH_STATE_COOKIE_NAME];
      res.clearCookie(OAUTH_STATE_COOKIE_NAME, clearStateOptions);

      if (oauthError) {
        return res.redirect(`${clientUrl}/login?error=oauth_cancelled`);
      }

      if (!code || !state || !expectedState || state !== expectedState) {
        return res.redirect(`${clientUrl}/login?error=oauth_state_mismatch`);
      }

      const oauthClient = clientFactory();
      if (!oauthClient) {
        return res.redirect(`${clientUrl}/login?error=oauth_not_configured`);
      }

      const { tokens } = await oauthClient.getToken(String(code));
      if (!tokens?.id_token) {
        return res.redirect(`${clientUrl}/login?error=oauth_missing_token`);
      }

      const ticket = await oauthClient.verifyIdToken({
        idToken: tokens.id_token,
        audience: process.env.GOOGLE_CLIENT_ID,
      });

      const payload = ticket.getPayload();
      if (!payload?.email || payload.email_verified !== true || !payload.sub) {
        return res.redirect(`${clientUrl}/login?error=email_not_verified`);
      }

      const normalizedEmail = payload.email.trim().toLowerCase();
      let user = await User.findOne({
        $or: [{ googleId: payload.sub }, { email: normalizedEmail }],
      });

      if (user) {
        let modified = false;
        if (!user.googleId) {
          user.googleId = payload.sub;
          modified = true;
        }
        if (!user.emailVerified) {
          user.emailVerified = true;
          modified = true;
        }
        if (!user.avatar && payload.picture) {
          user.avatar = payload.picture;
          modified = true;
        }
        if (modified) {
          await user.save();
        }
      } else {
        user = await User.create({
          name: payload.name || normalizedEmail.split('@')[0],
          email: normalizedEmail,
          googleId: payload.sub,
          authProvider: 'google',
          emailVerified: true,
          avatar: payload.picture || '',
          role: 'student',
        });
      }

      const token = signAuthToken(user);
      res.cookie(TOKEN_COOKIE_NAME, token, getCookieOptions());

      const targetPath = user.role === 'admin' ? '/admin' : '/student';
      return res.redirect(`${clientUrl}${targetPath}`);
    } catch {
      return res.redirect(`${clientUrl}/login?error=oauth_failed`);
    }
  };
}

export const googleAuthCallback = createGoogleAuthCallback();

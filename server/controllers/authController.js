/**
 * Authentication Controller
 */

import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';

const JWT_SECRET = process.env.JWT_SECRET || 'qumail-secret-key-change-in-production';
const JWT_EXPIRES_IN = '7d';

// In-memory user store (replace with database in production)
const users = new Map();

export class AuthController {
  /**
   * User login
   */
  login = async (req, res, next) => {
    try {
      const { email, password } = req.body;

      if (!email || !password) {
        return res.status(400).json({
          success: false,
          error: 'Email and password are required'
        });
      }

      const user = users.get(email);
      if (!user) {
        return res.status(401).json({
          success: false,
          error: 'Invalid credentials'
        });
      }

      const isValidPassword = await bcrypt.compare(password, user.passwordHash);
      if (!isValidPassword) {
        return res.status(401).json({
          success: false,
          error: 'Invalid credentials'
        });
      }

      const token = jwt.sign(
        { userId: user.id, email: user.email },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
      );

      res.json({
        success: true,
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name
        }
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * User logout
   */
  logout = async (req, res, next) => {
    try {
      // In a real app, you might blacklist the token here
      res.json({ success: true, message: 'Logged out successfully' });
    } catch (error) {
      next(error);
    }
  };

  /**
   * User registration
   */
  register = async (req, res, next) => {
    try {
      const { email, password, name } = req.body;

      if (!email || !password) {
        return res.status(400).json({
          success: false,
          error: 'Email and password are required'
        });
      }

      if (users.has(email)) {
        return res.status(400).json({
          success: false,
          error: 'User already exists'
        });
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const user = {
        id: `user_${Date.now()}`,
        email,
        name: name || email.split('@')[0],
        passwordHash,
        createdAt: new Date().toISOString()
      };

      users.set(email, user);

      const token = jwt.sign(
        { userId: user.id, email: user.email },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
      );

      res.status(201).json({
        success: true,
        token,
        user: {
          id: user.id,
          email: user.email,
          name: user.name
        }
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Verify JWT token
   */
  verifyToken = async (req, res, next) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
          success: false,
          error: 'No token provided'
        });
      }

      const token = authHeader.substring(7);
      const decoded = jwt.verify(token, JWT_SECRET);

      const user = users.get(decoded.email);
      if (!user) {
        return res.status(401).json({
          success: false,
          error: 'User not found'
        });
      }

      res.json({
        success: true,
        user: {
          id: user.id,
          email: user.email,
          name: user.name
        }
      });
    } catch (error) {
      if (error.name === 'JsonWebTokenError') {
        return res.status(401).json({
          success: false,
          error: 'Invalid token'
        });
      }
      next(error);
    }
  };

  /**
   * Refresh token
   */
  refreshToken = async (req, res, next) => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).json({
          success: false,
          error: 'No token provided'
        });
      }

      const token = authHeader.substring(7);
      const decoded = jwt.verify(token, JWT_SECRET, { ignoreExpiration: true });

      const user = users.get(decoded.email);
      if (!user) {
        return res.status(401).json({
          success: false,
          error: 'User not found'
        });
      }

      const newToken = jwt.sign(
        { userId: user.id, email: user.email },
        JWT_SECRET,
        { expiresIn: JWT_EXPIRES_IN }
      );

      res.json({
        success: true,
        token: newToken
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Initiate OAuth flow
   */
  initiateOAuth = async (req, res, next) => {
    try {
      const { provider } = req.params;
      
      // OAuth configuration would go here
      const oauthUrls = {
        google: `https://accounts.google.com/o/oauth2/v2/auth?client_id=${process.env.GOOGLE_CLIENT_ID}&redirect_uri=${encodeURIComponent(process.env.OAUTH_REDIRECT_URL)}/google/callback&response_type=code&scope=https://mail.google.com/`,
        microsoft: `https://login.microsoftonline.com/common/oauth2/v2.0/authorize?client_id=${process.env.MICROSOFT_CLIENT_ID}&redirect_uri=${encodeURIComponent(process.env.OAUTH_REDIRECT_URL)}/microsoft/callback&response_type=code&scope=https://outlook.office.com/Mail.ReadWrite`
      };

      if (!oauthUrls[provider]) {
        return res.status(400).json({
          success: false,
          error: 'Unsupported OAuth provider'
        });
      }

      res.json({
        success: true,
        authUrl: oauthUrls[provider]
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * OAuth callback handler
   */
  oauthCallback = async (req, res, next) => {
    try {
      const { provider } = req.params;
      const { code } = req.query;

      if (!code) {
        return res.status(400).json({
          success: false,
          error: 'Authorization code not provided'
        });
      }

      // Exchange code for tokens (implementation depends on provider)
      // This is a placeholder - actual implementation would call provider APIs
      
      res.json({
        success: true,
        message: `OAuth callback received for ${provider}`,
        code
      });
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Authentication Routes
 */

import express from 'express';
import { AuthController } from '../controllers/authController.js';

const router = express.Router();
const authController = new AuthController();

// User authentication
router.post('/login', authController.login);
router.post('/logout', authController.logout);
router.post('/register', authController.register);
router.get('/verify', authController.verifyToken);
router.post('/refresh', authController.refreshToken);

// OAuth for email providers
router.get('/oauth/:provider', authController.initiateOAuth);
router.get('/oauth/:provider/callback', authController.oauthCallback);

export default router;

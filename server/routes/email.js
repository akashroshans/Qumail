/**
 * Email Routes - Handles IMAP/SMTP email operations
 */

import express from 'express';
import { EmailController } from '../controllers/emailController.js';

const router = express.Router();
const emailController = new EmailController();

// Account configuration
router.post('/configure', emailController.configureAccount);
router.post('/test-connection', emailController.testConnection);
router.get('/accounts', emailController.getAccounts);
router.delete('/accounts/:accountId', emailController.removeAccount);

// Email operations
router.get('/fetch/:accountId', emailController.fetchEmails);
router.get('/fetch/:accountId/:folder', emailController.fetchEmailsByFolder);
router.get('/message/:accountId/:messageId', emailController.getMessage);
router.post('/send', emailController.sendEmail);
router.post('/send-encrypted', emailController.sendEncryptedEmail);

// Folder operations
router.get('/folders/:accountId', emailController.getFolders);
router.post('/move', emailController.moveEmail);
router.post('/mark-read', emailController.markAsRead);
router.delete('/message/:accountId/:messageId', emailController.deleteEmail);

// Search
router.post('/search/:accountId', emailController.searchEmails);

export default router;

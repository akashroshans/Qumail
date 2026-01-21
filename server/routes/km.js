/**
 * Key Manager Routes - Handles quantum key distribution operations
 * Follows ETSI QKD API specifications
 */

import express from 'express';
import { KMController } from '../controllers/kmController.js';

const router = express.Router();
const kmController = new KMController();

// KM Configuration
router.post('/configure', kmController.configure);
router.get('/status', kmController.getStatus);
router.post('/test-connection', kmController.testConnection);

// Key operations (ETSI QKD 014 compliant)
router.get('/keys/:saeId/enc_keys', kmController.getEncryptionKeys);
router.get('/keys/:saeId/dec_keys', kmController.getDecryptionKeys);
router.get('/keys/:saeId/status', kmController.getKeyStatus);

// Key lifecycle management
router.post('/keys/request', kmController.requestKey);
router.post('/keys/revoke', kmController.revokeKey);
router.get('/keys/:keyId', kmController.getKeyById);

// QKD path management
router.get('/paths', kmController.getQKDPaths);
router.post('/paths/select', kmController.selectPath);

// Statistics and monitoring
router.get('/stats', kmController.getStats);
router.get('/audit-log', kmController.getAuditLog);

export default router;

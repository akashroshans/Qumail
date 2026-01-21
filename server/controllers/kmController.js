/**
 * Key Manager Controller - Handles quantum key operations
 * Implements ETSI QKD 014 API specification
 */

import { KMService } from '../services/kmService.js';

const kmService = new KMService();

export class KMController {
  /**
   * Configure KM connection
   */
  configure = async (req, res, next) => {
    try {
      const { kmUrl, saeId, masterSaeId, certificate } = req.body;

      if (!kmUrl || !saeId) {
        return res.status(400).json({
          success: false,
          error: 'KM URL and SAE ID are required'
        });
      }

      const result = await kmService.configure({
        kmUrl,
        saeId,
        masterSaeId,
        certificate
      });

      res.json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get KM service status
   */
  getStatus = async (req, res, next) => {
    try {
      const status = await kmService.getStatus();
      res.json({ success: true, ...status });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Test KM connection
   */
  testConnection = async (req, res, next) => {
    try {
      const result = await kmService.testConnection();
      res.json({ success: true, connected: result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get encryption keys (ETSI QKD 014 - enc_keys)
   */
  getEncryptionKeys = async (req, res, next) => {
    try {
      const { saeId } = req.params;
      const { number = 1, size = 256 } = req.query;

      const keys = await kmService.getEncryptionKeys(saeId, {
        number: parseInt(number),
        size: parseInt(size)
      });

      res.json(keys);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get decryption keys (ETSI QKD 014 - dec_keys)
   */
  getDecryptionKeys = async (req, res, next) => {
    try {
      const { saeId } = req.params;
      const { key_IDs } = req.query;

      const keyIds = key_IDs ? JSON.parse(key_IDs) : [];
      const keys = await kmService.getDecryptionKeys(saeId, keyIds);

      res.json(keys);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get key status
   */
  getKeyStatus = async (req, res, next) => {
    try {
      const { saeId } = req.params;
      const status = await kmService.getKeyStatus(saeId);
      res.json({ success: true, ...status });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Request a new quantum key
   */
  requestKey = async (req, res, next) => {
    try {
      const { saeId, masterSaeId, keySize = 256, keyCount = 1, purpose } = req.body;

      if (!saeId) {
        return res.status(400).json({
          success: false,
          error: 'SAE ID is required'
        });
      }

      const result = await kmService.requestKey({
        saeId,
        masterSaeId,
        keySize,
        keyCount,
        purpose
      });

      res.json(result);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Revoke a quantum key
   */
  revokeKey = async (req, res, next) => {
    try {
      const { keyId, reason } = req.body;

      if (!keyId) {
        return res.status(400).json({
          success: false,
          error: 'Key ID is required'
        });
      }

      const result = await kmService.revokeKey(keyId, reason);
      res.json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get key by ID
   */
  getKeyById = async (req, res, next) => {
    try {
      const { keyId } = req.params;
      const key = await kmService.getKeyById(keyId);
      res.json({ success: true, key });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get available QKD paths
   */
  getQKDPaths = async (req, res, next) => {
    try {
      const paths = await kmService.getQKDPaths();
      res.json({ success: true, paths });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Select a QKD path
   */
  selectPath = async (req, res, next) => {
    try {
      const { pathId } = req.body;
      const result = await kmService.selectPath(pathId);
      res.json({ success: true, ...result });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get KM statistics
   */
  getStats = async (req, res, next) => {
    try {
      const stats = await kmService.getStats();
      res.json({ success: true, stats });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get audit log
   */
  getAuditLog = async (req, res, next) => {
    try {
      const { limit = 100, offset = 0 } = req.query;
      const logs = await kmService.getAuditLog({
        limit: parseInt(limit),
        offset: parseInt(offset)
      });
      res.json({ success: true, logs });
    } catch (error) {
      next(error);
    }
  };
}

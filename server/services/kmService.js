/**
 * Key Manager Service - Server-side implementation
 * Implements ETSI QKD 014 API for quantum key distribution
 */

import crypto from 'crypto';
import { v4 as uuidv4 } from 'uuid';

// Key states following ETSI QKD standards
const KEY_STATES = {
  AVAILABLE: 'available',
  RESERVED: 'reserved',
  IN_USE: 'in_use',
  EXPIRED: 'expired',
  REVOKED: 'revoked'
};

export class KMService {
  constructor() {
    this.config = null;
    this.isConnected = false;
    this.keys = new Map();
    this.auditLog = [];
    this.stats = {
      keysGenerated: 0,
      keysUsed: 0,
      keysRevoked: 0,
      totalBitsGenerated: 0
    };
    
    // Simulated QKD paths
    this.qkdPaths = [
      { id: 'path_1', name: 'Primary QKD Link', status: 'active', keyRate: 1000 },
      { id: 'path_2', name: 'Secondary QKD Link', status: 'standby', keyRate: 800 },
      { id: 'path_3', name: 'Backup QKD Link', status: 'inactive', keyRate: 500 }
    ];
    
    this.selectedPath = 'path_1';
  }

  /**
   * Configure KM service
   */
  async configure(config) {
    this.config = {
      kmUrl: config.kmUrl,
      saeId: config.saeId,
      masterSaeId: config.masterSaeId,
      certificate: config.certificate
    };

    // In production, this would establish connection to actual KM
    this.isConnected = true;
    this.logAudit('CONFIGURE', 'KM service configured', { saeId: config.saeId });

    return {
      connected: true,
      saeId: config.saeId,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Get KM service status
   */
  async getStatus() {
    return {
      connected: this.isConnected,
      saeId: this.config?.saeId,
      selectedPath: this.selectedPath,
      availableKeys: this.countAvailableKeys(),
      stats: this.stats,
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Test connection to KM
   */
  async testConnection() {
    // In production, this would test actual connection
    await this.simulateDelay(300);
    return this.isConnected;
  }

  /**
   * Generate a quantum-safe key (simulated)
   * In production, this would request from actual QKD system
   */
  generateQuantumKey(keySize = 256) {
    const keyBytes = keySize / 8;
    const keyBuffer = crypto.randomBytes(keyBytes);
    
    const key = {
      key_ID: uuidv4(),
      key: keyBuffer.toString('hex'),
      key_ID_extension: {},
      status: KEY_STATES.AVAILABLE,
      timestamp: new Date().toISOString(),
      size: keySize,
      algorithm: 'AES',
      qkd_path: this.selectedPath,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours
    };

    this.keys.set(key.key_ID, key);
    this.stats.keysGenerated++;
    this.stats.totalBitsGenerated += keySize;

    return key;
  }

  /**
   * Get encryption keys (ETSI QKD 014 - enc_keys)
   */
  async getEncryptionKeys(saeId, options = {}) {
    const { number = 1, size = 256 } = options;
    
    await this.simulateDelay(200);
    
    const keys = [];
    for (let i = 0; i < number; i++) {
      const key = this.generateQuantumKey(size);
      key.status = KEY_STATES.RESERVED;
      keys.push({
        key_ID: key.key_ID,
        key: key.key,
        key_ID_extension: key.key_ID_extension
      });
    }

    this.logAudit('GET_ENC_KEYS', `Generated ${number} encryption keys`, { saeId, number, size });

    return {
      keys,
      key_container_extension: {}
    };
  }

  /**
   * Get decryption keys (ETSI QKD 014 - dec_keys)
   */
  async getDecryptionKeys(saeId, keyIds) {
    await this.simulateDelay(200);

    const keys = [];
    const errors = [];

    for (const keyId of keyIds) {
      const key = this.keys.get(keyId);
      if (key) {
        if (key.status === KEY_STATES.REVOKED) {
          errors.push({ key_ID: keyId, error: 'Key has been revoked' });
        } else if (key.status === KEY_STATES.EXPIRED) {
          errors.push({ key_ID: keyId, error: 'Key has expired' });
        } else {
          keys.push({
            key_ID: key.key_ID,
            key: key.key,
            key_ID_extension: key.key_ID_extension
          });
          key.status = KEY_STATES.IN_USE;
          this.stats.keysUsed++;
        }
      } else {
        errors.push({ key_ID: keyId, error: 'Key not found' });
      }
    }

    this.logAudit('GET_DEC_KEYS', `Retrieved ${keys.length} decryption keys`, { saeId, requested: keyIds.length });

    return {
      keys,
      errors: errors.length > 0 ? errors : undefined,
      key_container_extension: {}
    };
  }

  /**
   * Get key status for SAE
   */
  async getKeyStatus(saeId) {
    const availableKeys = this.countAvailableKeys();
    const path = this.qkdPaths.find(p => p.id === this.selectedPath);

    return {
      source_KME_ID: 'KME_001',
      target_KME_ID: 'KME_002',
      master_SAE_ID: this.config?.masterSaeId || 'master_sae',
      slave_SAE_ID: saeId,
      key_size: 256,
      stored_key_count: availableKeys,
      max_key_count: 1000,
      max_key_per_request: 10,
      max_key_size: 512,
      min_key_size: 128,
      max_SAE_ID_count: 0,
      status_extension: {
        qkd_path: this.selectedPath,
        key_rate: path?.keyRate || 0
      }
    };
  }

  /**
   * Request a new key
   */
  async requestKey(options) {
    const { saeId, masterSaeId, keySize = 256, keyCount = 1, purpose } = options;

    await this.simulateDelay(300);

    const keys = [];
    for (let i = 0; i < keyCount; i++) {
      const key = this.generateQuantumKey(keySize);
      keys.push({
        key_ID: key.key_ID,
        key: key.key,
        status: key.status,
        timestamp: key.timestamp,
        expiresAt: key.expiresAt
      });
    }

    this.logAudit('REQUEST_KEY', `Requested ${keyCount} keys for ${purpose || 'general use'}`, { saeId, keyCount, keySize });

    return {
      status: 'success',
      keys,
      message: `${keyCount} key(s) generated successfully`
    };
  }

  /**
   * Revoke a key
   */
  async revokeKey(keyId, reason) {
    const key = this.keys.get(keyId);
    if (!key) {
      throw new Error('Key not found');
    }

    key.status = KEY_STATES.REVOKED;
    key.revokedAt = new Date().toISOString();
    key.revocationReason = reason;

    this.stats.keysRevoked++;
    this.logAudit('REVOKE_KEY', `Key revoked: ${reason}`, { keyId });

    return {
      keyId,
      status: KEY_STATES.REVOKED,
      revokedAt: key.revokedAt
    };
  }

  /**
   * Get key by ID
   */
  async getKeyById(keyId) {
    const key = this.keys.get(keyId);
    if (!key) {
      throw new Error('Key not found');
    }

    return {
      key_ID: key.key_ID,
      status: key.status,
      size: key.size,
      algorithm: key.algorithm,
      timestamp: key.timestamp,
      expiresAt: key.expiresAt,
      qkd_path: key.qkd_path
      // Note: We don't return the actual key material here for security
    };
  }

  /**
   * Get available QKD paths
   */
  async getQKDPaths() {
    return this.qkdPaths;
  }

  /**
   * Select a QKD path
   */
  async selectPath(pathId) {
    const path = this.qkdPaths.find(p => p.id === pathId);
    if (!path) {
      throw new Error('Path not found');
    }

    this.selectedPath = pathId;
    this.logAudit('SELECT_PATH', `Selected QKD path: ${path.name}`, { pathId });

    return {
      selectedPath: pathId,
      pathName: path.name,
      status: path.status
    };
  }

  /**
   * Get statistics
   */
  async getStats() {
    return {
      ...this.stats,
      activeKeys: this.countActiveKeys(),
      availableKeys: this.countAvailableKeys(),
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Get audit log
   */
  async getAuditLog(options = {}) {
    const { limit = 100, offset = 0 } = options;
    return this.auditLog.slice(offset, offset + limit);
  }

  // Helper methods
  
  countAvailableKeys() {
    let count = 0;
    for (const key of this.keys.values()) {
      if (key.status === KEY_STATES.AVAILABLE) count++;
    }
    return count;
  }

  countActiveKeys() {
    let count = 0;
    for (const key of this.keys.values()) {
      if (key.status === KEY_STATES.AVAILABLE || key.status === KEY_STATES.RESERVED || key.status === KEY_STATES.IN_USE) {
        count++;
      }
    }
    return count;
  }

  logAudit(action, message, details = {}) {
    this.auditLog.unshift({
      id: uuidv4(),
      action,
      message,
      details,
      timestamp: new Date().toISOString()
    });

    // Keep only last 1000 entries
    if (this.auditLog.length > 1000) {
      this.auditLog = this.auditLog.slice(0, 1000);
    }
  }

  simulateDelay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

/**
 * Security Service - Handles security configuration and logging
 */

import { SECURITY_LEVELS } from "../types";

class SecurityService {
  constructor() {
    this.isInitialized = false;
    this.securityLog = [];
    this.config = {
      level: SECURITY_LEVELS.QUANTUM_SECURE,
      autoEncrypt: true,
      keyRotationInterval: 3600000, // 1 hour
      auditLogging: true
    };
  }

  /**
   * Initialize the security service
   */
  async initialize() {
    try {
      this.isInitialized = true;
      this.log('INFO', 'Security Service initialized');
      console.log('Security Service initialized');
      return true;
    } catch (error) {
      console.error('Failed to initialize Security Service:', error);
      throw error;
    }
  }

  /**
   * Get current security configuration
   */
  getConfig() {
    return { ...this.config };
  }

  /**
   * Update security configuration
   */
  updateConfig(newConfig) {
    this.config = { ...this.config, ...newConfig };
    this.log('INFO', 'Security configuration updated', newConfig);
    return this.config;
  }

  /**
   * Set security level
   */
  setSecurityLevel(level) {
    if (!Object.values(SECURITY_LEVELS).includes(level)) {
      throw new Error(`Invalid security level: ${level}`);
    }
    this.config.level = level;
    this.log('INFO', `Security level set to ${level}`);
    return level;
  }

  /**
   * Get security level
   */
  getSecurityLevel() {
    return this.config.level;
  }

  /**
   * Log security event
   */
  log(level, message, details = {}) {
    const entry = {
      id: `log_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      timestamp: new Date().toISOString(),
      level,
      message,
      details
    };

    this.securityLog.unshift(entry);

    // Keep only last 1000 entries
    if (this.securityLog.length > 1000) {
      this.securityLog = this.securityLog.slice(0, 1000);
    }

    if (this.config.auditLogging) {
      console.log(`[SECURITY ${level}] ${message}`, details);
    }

    return entry;
  }

  /**
   * Get security log
   */
  getLog(options = {}) {
    const { limit = 100, offset = 0, level = null } = options;
    
    let logs = this.securityLog;
    
    if (level) {
      logs = logs.filter(log => log.level === level);
    }
    
    return logs.slice(offset, offset + limit);
  }

  /**
   * Clear security log
   */
  clearLog() {
    this.securityLog = [];
    this.log('INFO', 'Security log cleared');
  }

  /**
   * Validate encryption parameters
   */
  validateEncryptionParams(params) {
    const errors = [];

    if (!params.algorithm) {
      errors.push('Algorithm is required');
    }

    if (!params.keySize || params.keySize < 128) {
      errors.push('Key size must be at least 128 bits');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Generate security report
   */
  generateReport() {
    const now = new Date();
    const last24Hours = new Date(now - 24 * 60 * 60 * 1000);

    const recentLogs = this.securityLog.filter(
      log => new Date(log.timestamp) > last24Hours
    );

    return {
      generatedAt: now.toISOString(),
      config: this.config,
      statistics: {
        totalLogs: this.securityLog.length,
        last24Hours: recentLogs.length,
        byLevel: {
          INFO: recentLogs.filter(l => l.level === 'INFO').length,
          WARN: recentLogs.filter(l => l.level === 'WARN').length,
          ERROR: recentLogs.filter(l => l.level === 'ERROR').length
        }
      }
    };
  }

  /**
   * Check if system is secure
   */
  isSecure() {
    return this.isInitialized && 
           this.config.level !== SECURITY_LEVELS.NO_QUANTUM;
  }

  /**
   * Get security status
   */
  getStatus() {
    return {
      initialized: this.isInitialized,
      secure: this.isSecure(),
      level: this.config.level,
      autoEncrypt: this.config.autoEncrypt,
      auditLogging: this.config.auditLogging
    };
  }
}

// Export singleton instance
export const securityService = new SecurityService();
export default securityService;

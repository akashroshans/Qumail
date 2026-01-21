/**
 * Email Controller - Handles email operations via IMAP/SMTP
 */

import { EmailService } from '../services/emailService.js';

const emailService = new EmailService();

export class EmailController {
  /**
   * Configure a new email account
   */
  configureAccount = async (req, res, next) => {
    try {
      const { email, password, provider, imapHost, imapPort, smtpHost, smtpPort, useTLS } = req.body;

      if (!email || !password) {
        return res.status(400).json({
          success: false,
          error: 'Email and password are required'
        });
      }

      const result = await emailService.configureAccount({
        email,
        password,
        provider: provider || 'custom',
        imap: {
          host: imapHost,
          port: imapPort || 993,
          tls: useTLS !== false
        },
        smtp: {
          host: smtpHost,
          port: smtpPort || 587,
          secure: useTLS !== false
        }
      });

      res.json(result);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Test email connection
   */
  testConnection = async (req, res, next) => {
    try {
      const { email, password, provider, imapHost, imapPort, smtpHost, smtpPort } = req.body;

      const imapResult = await emailService.testIMAPConnection({
        email,
        password,
        host: imapHost,
        port: imapPort || 993
      });

      const smtpResult = await emailService.testSMTPConnection({
        email,
        password,
        host: smtpHost,
        port: smtpPort || 587
      });

      res.json({
        success: imapResult.success && smtpResult.success,
        imap: imapResult,
        smtp: smtpResult
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get configured accounts
   */
  getAccounts = async (req, res, next) => {
    try {
      const accounts = await emailService.getAccounts();
      res.json({ success: true, accounts });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Remove an account
   */
  removeAccount = async (req, res, next) => {
    try {
      const { accountId } = req.params;
      await emailService.removeAccount(accountId);
      res.json({ success: true, message: 'Account removed' });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Fetch emails from inbox
   */
  fetchEmails = async (req, res, next) => {
    try {
      const { accountId } = req.params;
      const { limit = 50, offset = 0 } = req.query;

      const emails = await emailService.fetchEmails(accountId, {
        limit: parseInt(limit),
        offset: parseInt(offset)
      });

      res.json({ success: true, emails });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Fetch emails from specific folder
   */
  fetchEmailsByFolder = async (req, res, next) => {
    try {
      const { accountId, folder } = req.params;
      const { limit = 50, offset = 0 } = req.query;

      const emails = await emailService.fetchEmailsByFolder(accountId, folder, {
        limit: parseInt(limit),
        offset: parseInt(offset)
      });

      res.json({ success: true, emails });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get a single message with full content
   */
  getMessage = async (req, res, next) => {
    try {
      const { accountId, messageId } = req.params;
      const message = await emailService.getMessage(accountId, messageId);
      res.json({ success: true, message });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Send an email
   */
  sendEmail = async (req, res, next) => {
    try {
      const { accountId, to, cc, bcc, subject, body, attachments } = req.body;

      if (!to || !subject || !body) {
        return res.status(400).json({
          success: false,
          error: 'To, subject, and body are required'
        });
      }

      const result = await emailService.sendEmail(accountId, {
        to,
        cc,
        bcc,
        subject,
        body,
        attachments
      });

      res.json(result);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Send an encrypted email
   */
  sendEncryptedEmail = async (req, res, next) => {
    try {
      const { accountId, to, cc, bcc, subject, body, attachments, keyId, encryptionParams } = req.body;

      if (!to || !subject || !body || !keyId) {
        return res.status(400).json({
          success: false,
          error: 'To, subject, body, and keyId are required'
        });
      }

      const result = await emailService.sendEncryptedEmail(accountId, {
        to,
        cc,
        bcc,
        subject,
        body,
        attachments,
        keyId,
        encryptionParams
      });

      res.json(result);
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get email folders
   */
  getFolders = async (req, res, next) => {
    try {
      const { accountId } = req.params;
      const folders = await emailService.getFolders(accountId);
      res.json({ success: true, folders });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Move email to folder
   */
  moveEmail = async (req, res, next) => {
    try {
      const { accountId, messageId, targetFolder } = req.body;
      await emailService.moveEmail(accountId, messageId, targetFolder);
      res.json({ success: true, message: 'Email moved' });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Mark email as read
   */
  markAsRead = async (req, res, next) => {
    try {
      const { accountId, messageId, isRead } = req.body;
      await emailService.markAsRead(accountId, messageId, isRead);
      res.json({ success: true });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Delete email
   */
  deleteEmail = async (req, res, next) => {
    try {
      const { accountId, messageId } = req.params;
      await emailService.deleteEmail(accountId, messageId);
      res.json({ success: true, message: 'Email deleted' });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Search emails
   */
  searchEmails = async (req, res, next) => {
    try {
      const { accountId } = req.params;
      const { query, folder, from, to, dateFrom, dateTo } = req.body;

      const results = await emailService.searchEmails(accountId, {
        query,
        folder,
        from,
        to,
        dateFrom,
        dateTo
      });

      res.json({ success: true, results });
    } catch (error) {
      next(error);
    }
  };
}

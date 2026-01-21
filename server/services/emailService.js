/**
 * Email Service - Server-side implementation with IMAP/SMTP
 */

import Imap from 'imap';
import { simpleParser } from 'mailparser';
import nodemailer from 'nodemailer';
import { v4 as uuidv4 } from 'uuid';

// Email provider configurations
const PROVIDER_CONFIGS = {
  gmail: {
    imap: { host: 'imap.gmail.com', port: 993, tls: true },
    smtp: { host: 'smtp.gmail.com', port: 587, secure: false }
  },
  outlook: {
    imap: { host: 'outlook.office365.com', port: 993, tls: true },
    smtp: { host: 'smtp.office365.com', port: 587, secure: false }
  },
  yahoo: {
    imap: { host: 'imap.mail.yahoo.com', port: 993, tls: true },
    smtp: { host: 'smtp.mail.yahoo.com', port: 587, secure: false }
  }
};

export class EmailService {
  constructor() {
    this.accounts = new Map();
    this.connections = new Map();
  }

  /**
   * Configure an email account
   */
  async configureAccount(config) {
    const accountId = uuidv4();
    
    const providerConfig = PROVIDER_CONFIGS[config.provider] || {};
    
    const accountData = {
      id: accountId,
      email: config.email,
      password: config.password,
      provider: config.provider,
      imap: {
        ...providerConfig.imap,
        ...config.imap
      },
      smtp: {
        ...providerConfig.smtp,
        ...config.smtp
      },
      createdAt: new Date().toISOString()
    };

    // Test connections
    const imapTest = await this.testIMAPConnection(accountData);
    if (!imapTest.success) {
      throw new Error(`IMAP connection failed: ${imapTest.error}`);
    }

    const smtpTest = await this.testSMTPConnection(accountData);
    if (!smtpTest.success) {
      throw new Error(`SMTP connection failed: ${smtpTest.error}`);
    }

    this.accounts.set(accountId, accountData);

    return {
      success: true,
      accountId,
      message: 'Account configured successfully'
    };
  }

  /**
   * Test IMAP connection
   */
  async testIMAPConnection(config) {
    return new Promise((resolve) => {
      const imap = new Imap({
        user: config.email,
        password: config.password,
        host: config.imap?.host || config.host,
        port: config.imap?.port || config.port || 993,
        tls: config.imap?.tls !== false,
        tlsOptions: { rejectUnauthorized: false }
      });

      const timeout = setTimeout(() => {
        imap.end();
        resolve({ success: false, error: 'Connection timeout' });
      }, 10000);

      imap.once('ready', () => {
        clearTimeout(timeout);
        imap.end();
        resolve({ success: true });
      });

      imap.once('error', (err) => {
        clearTimeout(timeout);
        resolve({ success: false, error: err.message });
      });

      imap.connect();
    });
  }

  /**
   * Test SMTP connection
   */
  async testSMTPConnection(config) {
    try {
      const transporter = nodemailer.createTransport({
        host: config.smtp?.host || config.smtpHost,
        port: config.smtp?.port || config.smtpPort || 587,
        secure: config.smtp?.secure || false,
        auth: {
          user: config.email,
          pass: config.password
        }
      });

      await transporter.verify();
      return { success: true };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Get all configured accounts
   */
  async getAccounts() {
    const accounts = [];
    for (const [id, account] of this.accounts) {
      accounts.push({
        id,
        email: account.email,
        provider: account.provider,
        createdAt: account.createdAt
      });
    }
    return accounts;
  }

  /**
   * Remove an account
   */
  async removeAccount(accountId) {
    if (this.connections.has(accountId)) {
      const conn = this.connections.get(accountId);
      conn.end();
      this.connections.delete(accountId);
    }
    this.accounts.delete(accountId);
  }

  /**
   * Get IMAP connection for an account
   */
  getIMAPConnection(accountId) {
    const account = this.accounts.get(accountId);
    if (!account) {
      throw new Error('Account not found');
    }

    return new Promise((resolve, reject) => {
      const imap = new Imap({
        user: account.email,
        password: account.password,
        host: account.imap.host,
        port: account.imap.port,
        tls: account.imap.tls,
        tlsOptions: { rejectUnauthorized: false }
      });

      imap.once('ready', () => resolve(imap));
      imap.once('error', reject);
      imap.connect();
    });
  }

  /**
   * Fetch emails from inbox
   */
  async fetchEmails(accountId, options = {}) {
    const { limit = 50, offset = 0 } = options;
    return this.fetchEmailsByFolder(accountId, 'INBOX', { limit, offset });
  }

  /**
   * Fetch emails from a specific folder
   */
  async fetchEmailsByFolder(accountId, folder, options = {}) {
    const { limit = 50, offset = 0 } = options;
    const imap = await this.getIMAPConnection(accountId);

    return new Promise((resolve, reject) => {
      const emails = [];

      imap.openBox(folder, true, (err, box) => {
        if (err) {
          imap.end();
          return reject(err);
        }

        const total = box.messages.total;
        if (total === 0) {
          imap.end();
          return resolve([]);
        }

        const start = Math.max(1, total - offset - limit + 1);
        const end = Math.max(1, total - offset);

        const fetch = imap.seq.fetch(`${start}:${end}`, {
          bodies: ['HEADER.FIELDS (FROM TO SUBJECT DATE)', 'TEXT'],
          struct: true
        });

        fetch.on('message', (msg, seqno) => {
          const email = { seqno };

          msg.on('body', (stream, info) => {
            let buffer = '';
            stream.on('data', (chunk) => {
              buffer += chunk.toString('utf8');
            });
            stream.once('end', () => {
              if (info.which.includes('HEADER')) {
                const parsed = Imap.parseHeader(buffer);
                email.from = parsed.from?.[0] || '';
                email.to = parsed.to?.[0] || '';
                email.subject = parsed.subject?.[0] || '';
                email.date = parsed.date?.[0] || '';
              }
            });
          });

          msg.once('attributes', (attrs) => {
            email.uid = attrs.uid;
            email.flags = attrs.flags;
          });

          msg.once('end', () => {
            emails.push(email);
          });
        });

        fetch.once('error', (err) => {
          imap.end();
          reject(err);
        });

        fetch.once('end', () => {
          imap.end();
          resolve(emails.reverse());
        });
      });
    });
  }

  /**
   * Get a single message with full content
   */
  async getMessage(accountId, messageId) {
    const imap = await this.getIMAPConnection(accountId);

    return new Promise((resolve, reject) => {
      imap.openBox('INBOX', true, (err) => {
        if (err) {
          imap.end();
          return reject(err);
        }

        const fetch = imap.fetch(messageId, { bodies: '' });

        fetch.on('message', (msg) => {
          msg.on('body', (stream) => {
            simpleParser(stream, (err, parsed) => {
              if (err) {
                imap.end();
                return reject(err);
              }

              imap.end();
              resolve({
                id: messageId,
                from: parsed.from?.text,
                to: parsed.to?.text,
                cc: parsed.cc?.text,
                subject: parsed.subject,
                date: parsed.date,
                text: parsed.text,
                html: parsed.html,
                attachments: parsed.attachments?.map(att => ({
                  filename: att.filename,
                  contentType: att.contentType,
                  size: att.size
                }))
              });
            });
          });
        });

        fetch.once('error', (err) => {
          imap.end();
          reject(err);
        });
      });
    });
  }

  /**
   * Send an email
   */
  async sendEmail(accountId, emailData) {
    const account = this.accounts.get(accountId);
    if (!account) {
      throw new Error('Account not found');
    }

    const transporter = nodemailer.createTransport({
      host: account.smtp.host,
      port: account.smtp.port,
      secure: account.smtp.secure,
      auth: {
        user: account.email,
        pass: account.password
      }
    });

    const mailOptions = {
      from: account.email,
      to: emailData.to,
      cc: emailData.cc,
      bcc: emailData.bcc,
      subject: emailData.subject,
      text: emailData.body,
      html: emailData.html || emailData.body,
      attachments: emailData.attachments
    };

    const result = await transporter.sendMail(mailOptions);

    return {
      success: true,
      messageId: result.messageId,
      message: 'Email sent successfully'
    };
  }

  /**
   * Send an encrypted email
   */
  async sendEncryptedEmail(accountId, emailData) {
    // The encryption should be done by the encryptionService
    // Here we just send the already-encrypted content
    return this.sendEmail(accountId, {
      ...emailData,
      headers: {
        'X-Qumail-Encrypted': 'true',
        'X-Qumail-KeyId': emailData.keyId,
        'X-Qumail-Algorithm': emailData.encryptionParams?.algorithm || 'AES-256-GCM'
      }
    });
  }

  /**
   * Get email folders
   */
  async getFolders(accountId) {
    const imap = await this.getIMAPConnection(accountId);

    return new Promise((resolve, reject) => {
      imap.getBoxes((err, boxes) => {
        imap.end();
        if (err) return reject(err);

        const folders = this.flattenFolders(boxes);
        resolve(folders);
      });
    });
  }

  /**
   * Helper to flatten folder structure
   */
  flattenFolders(boxes, prefix = '') {
    const folders = [];
    for (const [name, box] of Object.entries(boxes)) {
      const fullPath = prefix ? `${prefix}/${name}` : name;
      folders.push({
        name,
        path: fullPath,
        delimiter: box.delimiter,
        children: box.children ? this.flattenFolders(box.children, fullPath) : []
      });
    }
    return folders;
  }

  /**
   * Move email to folder
   */
  async moveEmail(accountId, messageId, targetFolder) {
    const imap = await this.getIMAPConnection(accountId);

    return new Promise((resolve, reject) => {
      imap.openBox('INBOX', false, (err) => {
        if (err) {
          imap.end();
          return reject(err);
        }

        imap.move(messageId, targetFolder, (err) => {
          imap.end();
          if (err) return reject(err);
          resolve({ success: true });
        });
      });
    });
  }

  /**
   * Mark email as read/unread
   */
  async markAsRead(accountId, messageId, isRead = true) {
    const imap = await this.getIMAPConnection(accountId);

    return new Promise((resolve, reject) => {
      imap.openBox('INBOX', false, (err) => {
        if (err) {
          imap.end();
          return reject(err);
        }

        const method = isRead ? 'addFlags' : 'delFlags';
        imap[method](messageId, '\\Seen', (err) => {
          imap.end();
          if (err) return reject(err);
          resolve({ success: true });
        });
      });
    });
  }

  /**
   * Delete email
   */
  async deleteEmail(accountId, messageId) {
    const imap = await this.getIMAPConnection(accountId);

    return new Promise((resolve, reject) => {
      imap.openBox('INBOX', false, (err) => {
        if (err) {
          imap.end();
          return reject(err);
        }

        imap.addFlags(messageId, '\\Deleted', (err) => {
          if (err) {
            imap.end();
            return reject(err);
          }

          imap.expunge((err) => {
            imap.end();
            if (err) return reject(err);
            resolve({ success: true });
          });
        });
      });
    });
  }

  /**
   * Search emails
   */
  async searchEmails(accountId, criteria) {
    const imap = await this.getIMAPConnection(accountId);

    return new Promise((resolve, reject) => {
      imap.openBox(criteria.folder || 'INBOX', true, (err) => {
        if (err) {
          imap.end();
          return reject(err);
        }

        const searchCriteria = [];
        if (criteria.query) {
          searchCriteria.push(['OR', ['SUBJECT', criteria.query], ['BODY', criteria.query]]);
        }
        if (criteria.from) {
          searchCriteria.push(['FROM', criteria.from]);
        }
        if (criteria.to) {
          searchCriteria.push(['TO', criteria.to]);
        }
        if (criteria.dateFrom) {
          searchCriteria.push(['SINCE', new Date(criteria.dateFrom)]);
        }
        if (criteria.dateTo) {
          searchCriteria.push(['BEFORE', new Date(criteria.dateTo)]);
        }

        if (searchCriteria.length === 0) {
          searchCriteria.push('ALL');
        }

        imap.search(searchCriteria, (err, results) => {
          imap.end();
          if (err) return reject(err);
          resolve(results);
        });
      });
    });
  }
}

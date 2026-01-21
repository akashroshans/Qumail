/**
 * Message Controller - Handles message operations between sender and receiver
 */

import { v4 as uuidv4 } from 'uuid';

// In-memory message store (replace with database in production)
const messages = new Map();

// Message indices for quick lookup
const inboxIndex = []; // Messages for receiver
const sentIndex = [];  // Messages from sender

export class MessageController {
  /**
   * Send a new encrypted message
   */
  sendMessage = async (req, res, next) => {
    try {
      const {
        id,
        from,
        to,
        subject,
        body,
        keyId,
        encryption,
        attachments,
        timestamp
      } = req.body;

      const messageId = id || uuidv4();
      
      const message = {
        id: messageId,
        from: from || 'sender@qumail.local',
        to: to || 'receiver@qumail.local',
        subject,
        body,
        keyId,
        encryption: encryption || {
          algorithm: 'AES-256-GCM',
          keySize: 256,
          quantumSecured: true
        },
        attachments: attachments || [],
        timestamp: timestamp || new Date().toISOString(),
        status: 'delivered',
        read: false
      };

      // Store message
      messages.set(messageId, message);
      
      // Add to indices
      inboxIndex.unshift(messageId);
      sentIndex.unshift(messageId);

      console.log(`[MESSAGE] New encrypted message: ${messageId} from ${message.from} to ${message.to}`);

      res.status(201).json({
        success: true,
        messageId,
        message: 'Message sent successfully',
        timestamp: message.timestamp
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get inbox messages (for receiver)
   */
  getInbox = async (req, res, next) => {
    try {
      const { limit = 50, offset = 0 } = req.query;
      
      const messageIds = inboxIndex.slice(
        parseInt(offset),
        parseInt(offset) + parseInt(limit)
      );
      
      const inboxMessages = messageIds
        .map(id => messages.get(id))
        .filter(Boolean);

      res.json({
        success: true,
        messages: inboxMessages,
        total: inboxIndex.length,
        unread: inboxMessages.filter(m => !m.read).length
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get sent messages (for sender)
   */
  getSent = async (req, res, next) => {
    try {
      const { limit = 50, offset = 0 } = req.query;
      
      const messageIds = sentIndex.slice(
        parseInt(offset),
        parseInt(offset) + parseInt(limit)
      );
      
      const sentMessages = messageIds
        .map(id => messages.get(id))
        .filter(Boolean);

      res.json({
        success: true,
        messages: sentMessages,
        total: sentIndex.length
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get a specific message by ID
   */
  getMessage = async (req, res, next) => {
    try {
      const { messageId } = req.params;
      
      const message = messages.get(messageId);
      
      if (!message) {
        return res.status(404).json({
          success: false,
          error: 'Message not found'
        });
      }

      res.json({
        success: true,
        message
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Mark message as read
   */
  markAsRead = async (req, res, next) => {
    try {
      const { messageId } = req.params;
      
      const message = messages.get(messageId);
      
      if (!message) {
        return res.status(404).json({
          success: false,
          error: 'Message not found'
        });
      }

      message.read = true;
      message.readAt = new Date().toISOString();

      res.json({
        success: true,
        message: 'Message marked as read'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Delete a message
   */
  deleteMessage = async (req, res, next) => {
    try {
      const { messageId } = req.params;
      
      if (!messages.has(messageId)) {
        return res.status(404).json({
          success: false,
          error: 'Message not found'
        });
      }

      messages.delete(messageId);
      
      // Remove from indices
      const inboxIdx = inboxIndex.indexOf(messageId);
      if (inboxIdx > -1) inboxIndex.splice(inboxIdx, 1);
      
      const sentIdx = sentIndex.indexOf(messageId);
      if (sentIdx > -1) sentIndex.splice(sentIdx, 1);

      res.json({
        success: true,
        message: 'Message deleted'
      });
    } catch (error) {
      next(error);
    }
  };

  /**
   * Get unread message count
   */
  getUnreadCount = async (req, res, next) => {
    try {
      let unreadCount = 0;
      
      for (const id of inboxIndex) {
        const message = messages.get(id);
        if (message && !message.read) {
          unreadCount++;
        }
      }

      res.json({
        success: true,
        count: unreadCount
      });
    } catch (error) {
      next(error);
    }
  };
}

// Export message store for other modules if needed
export const messageStore = {
  get: (id) => messages.get(id),
  getAll: () => Array.from(messages.values()),
  count: () => messages.size
};

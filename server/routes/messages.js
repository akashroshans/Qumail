/**
 * Message Routes - Handles message storage and relay between sender and receiver
 */

import express from 'express';
import { MessageController } from '../controllers/messageController.js';

const router = express.Router();
const messageController = new MessageController();

// Send a new message (from sender to receiver)
router.post('/send', messageController.sendMessage);

// Get inbox messages (for receiver)
router.get('/inbox', messageController.getInbox);

// Get sent messages (for sender)
router.get('/sent', messageController.getSent);

// Get a specific message by ID
router.get('/:messageId', messageController.getMessage);

// Mark message as read
router.patch('/:messageId/read', messageController.markAsRead);

// Delete a message
router.delete('/:messageId', messageController.deleteMessage);

// Get message count (unread)
router.get('/count/unread', messageController.getUnreadCount);

export default router;

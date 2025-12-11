import express from 'express';
import { submitContactForm, getAllMessages, replyToMessage, getUserMessages } from '../controllers/contactController';
import { protect, restrictTo, optionalAuth } from '../middleware/auth';

const router = express.Router();

// Submit contact form (for customer frontend) - Optional auth to track user
router.post('/', optionalAuth, submitContactForm);

// Get user messages (for customer frontend) - require authentication
router.get('/messages', protect, getUserMessages);

// Admin routes - require authentication and admin role
router.get('/admin/messages', protect, restrictTo('admin'), getAllMessages);
router.post('/reply', protect, restrictTo('admin'), replyToMessage);

export default router;

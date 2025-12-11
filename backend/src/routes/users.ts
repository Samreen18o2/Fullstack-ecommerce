import express from 'express';
import { protect, restrictTo } from '../middleware/auth';
import {
  getAllUsers,
  getUserById,
  toggleUserStatus,
  deleteUser
} from '../controllers/userController';

const router = express.Router();

// All routes require authentication and admin role
router.use(protect);
router.use(restrictTo('admin'));

// Get all users
router.get('/', getAllUsers);

// Get single user by ID
router.get('/:id', getUserById);

// Toggle user status (block/unblock)
router.patch('/:id/status', toggleUserStatus);

// Delete user
router.delete('/:id', deleteUser);

export default router;


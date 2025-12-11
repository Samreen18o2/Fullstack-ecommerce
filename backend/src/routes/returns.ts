import express from 'express';
import {
  createReturnRequest,
  getUserReturns,
  getReturnRequest,
  getAllReturns,
  approveReturn,
  rejectReturn,
  cancelReturn
} from '../controllers/returnController';
import { protect, restrictTo } from '../middleware/auth';

const router = express.Router();

// Customer routes
router.post('/', protect, createReturnRequest);
router.get('/user', protect, getUserReturns);
router.get('/:returnId', protect, getReturnRequest);
router.put('/:returnId/cancel', protect, cancelReturn);

// Admin routes
router.get('/admin/all', protect, restrictTo('admin'), getAllReturns);
router.put('/admin/:returnId/approve', protect, restrictTo('admin'), approveReturn);
router.put('/admin/:returnId/reject', protect, restrictTo('admin'), rejectReturn);

export default router;


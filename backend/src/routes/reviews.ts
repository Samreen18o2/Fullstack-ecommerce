import express from 'express';
import { protect } from '../middleware/auth';
import {
  createReview,
  getProductReviews,
  getUserReviews,
  updateReview,
  deleteReview,
  checkCanReview
} from '../controllers/reviewController';

const router = express.Router();

// Public routes
router.get('/product/:productId', getProductReviews);

// Protected routes
router.post('/', protect, createReview);
router.get('/user/:userId?', protect, getUserReviews);
router.put('/:reviewId', protect, updateReview);
router.delete('/:reviewId', protect, deleteReview);
router.get('/check/:productId', protect, checkCanReview);

export default router;


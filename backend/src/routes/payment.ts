import express from 'express';
import {
  createPaymentIntent,
  confirmPayment,
  getUserOrders,
  getOrder,
  createCodOrder
} from '../controllers/paymentController';
import { protect } from '../middleware/auth';

const router = express.Router();

// All payment routes require authentication
router.use(protect);

// Create payment intent
router.post('/create-payment-intent', createPaymentIntent);

// Confirm payment and create order
router.post('/confirm-payment', confirmPayment);

// Create COD order
router.post('/cod-order', createCodOrder);

// Get user orders
router.get('/orders', getUserOrders);

// Get single order
router.get('/orders/:orderId', getOrder);

export default router;


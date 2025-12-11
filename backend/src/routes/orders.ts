import express from 'express';
import { getOrderById, getOrders, updateOrderStatus } from '../controllers/orderController';
import { protect, restrictTo } from '../middleware/auth';

const router = express.Router();

router.use(protect, restrictTo('admin'));

router.get('/', getOrders);
router.get('/:id', getOrderById);
router.patch('/:id/status', updateOrderStatus);

export default router;


import { Request, Response } from 'express';
import Order, { PaymentMethod } from '../models/Order';
import User from '../models/User';

const ORDER_STATUSES = ['pending', 'processing', 'shipped', 'delivered', 'cancelled'] as const;
const PAYMENT_METHODS: PaymentMethod[] = ['online', 'cod'];

interface OrderSummary {
  totalOrders: number;
  totalRevenue: number;
  statusCounts: Record<(typeof ORDER_STATUSES)[number], number>;
  paymentMethods: Record<PaymentMethod, number>;
}

const getDefaultSummary = (): OrderSummary => ({
  totalOrders: 0,
  totalRevenue: 0,
  statusCounts: ORDER_STATUSES.reduce((acc, status) => {
    acc[status] = 0;
    return acc;
  }, {} as Record<(typeof ORDER_STATUSES)[number], number>),
  paymentMethods: PAYMENT_METHODS.reduce((acc, method) => {
    acc[method] = 0;
    return acc;
  }, {} as Record<PaymentMethod, number>)
});

const buildOrderSummary = async (): Promise<OrderSummary> => {
  const defaultSummary = getDefaultSummary();

  const summaryResult = await Order.aggregate([
    {
      $group: {
        _id: null,
        totalOrders: { $sum: 1 },
        totalRevenue: { $sum: '$total' },
        pending: { $sum: { $cond: [{ $eq: ['$orderStatus', 'pending'] }, 1, 0] } },
        processing: { $sum: { $cond: [{ $eq: ['$orderStatus', 'processing'] }, 1, 0] } },
        shipped: { $sum: { $cond: [{ $eq: ['$orderStatus', 'shipped'] }, 1, 0] } },
        delivered: { $sum: { $cond: [{ $eq: ['$orderStatus', 'delivered'] }, 1, 0] } },
        cancelled: { $sum: { $cond: [{ $eq: ['$orderStatus', 'cancelled'] }, 1, 0] } },
        onlinePayments: { $sum: { $cond: [{ $eq: ['$paymentMethod', 'online'] }, 1, 0] } },
        codPayments: { $sum: { $cond: [{ $eq: ['$paymentMethod', 'cod'] }, 1, 0] } }
      }
    }
  ]);

  if (!summaryResult.length) {
    return defaultSummary;
  }

  const summary = summaryResult[0];

  return {
    totalOrders: summary.totalOrders ?? 0,
    totalRevenue: summary.totalRevenue ?? 0,
    statusCounts: {
      pending: summary.pending ?? 0,
      processing: summary.processing ?? 0,
      shipped: summary.shipped ?? 0,
      delivered: summary.delivered ?? 0,
      cancelled: summary.cancelled ?? 0
    },
    paymentMethods: {
      online: summary.onlinePayments ?? 0,
      cod: summary.codPayments ?? 0
    }
  };
};

const hydrateOrdersWithUsers = async (orders: any[]) => {
  const userIds = Array.from(new Set(orders.map(order => order.userId).filter(Boolean)));

  if (!userIds.length) {
    return orders;
  }

  const users = await User.find({ _id: { $in: userIds } })
    .select('firstName lastName email')
    .lean();

  const userMap = new Map(users.map(user => [String(user._id), user]));

  return orders.map(order => ({
    ...order,
    user: userMap.get(order.userId) || null
  }));
};

export const getOrders = async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = '1', limit = '10', status, search, paymentMethod } = req.query;

    const pageNum = Math.max(parseInt(page as string, 10) || 1, 1);
    const limitNum = Math.min(Math.max(parseInt(limit as string, 10) || 10, 1), 100);
    const skip = (pageNum - 1) * limitNum;

    const filter: Record<string, any> = {};

    if (status && ORDER_STATUSES.includes(status as any)) {
      filter.orderStatus = status;
    }

    if (paymentMethod && PAYMENT_METHODS.includes(paymentMethod as PaymentMethod)) {
      filter.paymentMethod = paymentMethod;
    }

    if (search && typeof search === 'string' && search.trim().length) {
      const regex = new RegExp(search.trim(), 'i');
      filter.$or = [
        { orderNumber: regex },
        { 'shippingAddress.email': regex },
        { 'shippingAddress.firstName': regex },
        { 'shippingAddress.lastName': regex }
      ];
    }

    const [orders, totalOrders, summary] = await Promise.all([
      Order.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .lean(),
      Order.countDocuments(filter),
      buildOrderSummary()
    ]);

    const enrichedOrders = await hydrateOrdersWithUsers(orders);

    res.json({
      orders: enrichedOrders,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: totalOrders,
        pages: Math.ceil(totalOrders / limitNum)
      },
      summary
    });
  } catch (error: any) {
    console.error('Error fetching orders:', error);
    res.status(500).json({ error: 'Failed to fetch orders' });
  }
};

export const getOrderById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const order = await Order.findById(id).lean();

    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    const user = order.userId
      ? await User.findById(order.userId).select('firstName lastName email role')
      : null;

    res.json({
      order: {
        ...order,
        user: user ? user.toObject() : null
      }
    });
  } catch (error: any) {
    console.error('Error fetching order:', error);
    res.status(500).json({ error: 'Failed to fetch order' });
  }
};

export const updateOrderStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { orderStatus } = req.body;

    if (!orderStatus || !ORDER_STATUSES.includes(orderStatus)) {
      res.status(400).json({ error: 'Invalid order status' });
      return;
    }

    const order = await Order.findById(id);

    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    order.orderStatus = orderStatus;
    await order.save();

    const user = order.userId
      ? await User.findById(order.userId).select('firstName lastName email role')
      : null;

    res.json({
      message: 'Order status updated successfully',
      order: {
        ...order.toObject(),
        user: user ? user.toObject() : null
      }
    });
  } catch (error: any) {
    console.error('Error updating order status:', error);
    res.status(500).json({ error: 'Failed to update order status' });
  }
};


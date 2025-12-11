import { Request, Response } from 'express';
import Return, { IReturn, ReturnStatus, ReturnReason } from '../models/Return';
import Order from '../models/Order';
import Product from '../models/Product';
import Stripe from 'stripe';

// Lazy initialization of Stripe
const getStripe = (): Stripe => {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error('STRIPE_SECRET_KEY is not configured');
  }
  return new Stripe(secretKey);
};

// Create return request (Customer)
export const createReturnRequest = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    
    console.log('Create return request - userId:', userId);
    console.log('Request body:', JSON.stringify(req.body, null, 2));
    
    if (!userId) {
      console.log('No userId found, returning 401');
      res.status(401).json({ error: 'Unauthorized. Please log in.' });
      return;
    }

    const { orderId, items, reason, reasonDetails } = req.body;

    if (!orderId || !items || !Array.isArray(items) || items.length === 0) {
      console.log('Validation failed - orderId:', orderId, 'items:', items);
      res.status(400).json({ error: 'Order ID and items are required' });
      return;
    }

    if (!reason || !Object.values(ReturnReason).includes(reason)) {
      console.log('Validation failed - reason:', reason, 'valid reasons:', Object.values(ReturnReason));
      res.status(400).json({ error: 'Valid return reason is required' });
      return;
    }

    // Verify order belongs to user
    const order = await Order.findOne({ _id: orderId, userId });
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    // Check if order is eligible for return (delivered orders only)
    if (order.orderStatus !== 'delivered') {
      res.status(400).json({ 
        error: 'Only delivered orders can be returned',
        orderStatus: order.orderStatus 
      });
      return;
    }

    // Check if return already exists for this order
    const existingReturn = await Return.findOne({ 
      orderId, 
      status: { $in: [ReturnStatus.PENDING, ReturnStatus.APPROVED] } 
    });
    if (existingReturn) {
      res.status(400).json({ error: 'A return request already exists for this order' });
      return;
    }

    // Validate return items against order items
    const orderItemsMap = new Map(
      order.items.map(item => [`${item.productId}-${item.selectedSize || ''}`, item])
    );

    let refundAmount = 0;
    const validatedItems = [];

    for (const returnItem of items) {
      const key = `${returnItem.productId}-${returnItem.selectedSize || ''}`;
      const orderItem = orderItemsMap.get(key);

      if (!orderItem) {
        res.status(400).json({ 
          error: `Item ${returnItem.productId} not found in order` 
        });
        return;
      }

      if (returnItem.quantity > orderItem.quantity) {
        res.status(400).json({ 
          error: `Return quantity cannot exceed ordered quantity for ${orderItem.productName}` 
        });
        return;
      }

      // Validate item reason
      const itemReason = returnItem.reason || reason;
      if (!itemReason || !Object.values(ReturnReason).includes(itemReason as ReturnReason)) {
        res.status(400).json({ 
          error: `Invalid return reason for item ${orderItem.productName}: ${itemReason}` 
        });
        return;
      }

      validatedItems.push({
        productId: returnItem.productId,
        productName: orderItem.productName,
        quantity: returnItem.quantity,
        price: orderItem.price,
        reason: itemReason as ReturnReason,
        selectedSize: returnItem.selectedSize || orderItem.selectedSize
      });

      refundAmount += orderItem.price * returnItem.quantity;
    }

    // Add tax and shipping proportionally (optional - you can adjust this logic)
    const itemSubtotal = validatedItems.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const orderSubtotal = order.items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const refundRatio = itemSubtotal / orderSubtotal;
    
    // Refund proportional tax (shipping usually not refunded)
    const proportionalTax = order.tax * refundRatio;
    refundAmount += proportionalTax;

    // Create return request
    console.log('Creating return request with data:', {
      userId,
      orderId,
      orderNumber: order.orderNumber,
      itemsCount: validatedItems.length,
      reason,
      refundAmount: Math.round(refundAmount * 100) / 100
    });
    
    const returnRequest = await Return.create({
      userId,
      orderId,
      orderNumber: order.orderNumber,
      items: validatedItems,
      reason,
      reasonDetails,
      refundAmount: Math.round(refundAmount * 100) / 100, // Round to 2 decimals
      status: ReturnStatus.PENDING,
      requestedAt: new Date()
    });

    console.log('Return request created successfully:', returnRequest.returnNumber);
    res.status(201).json({
      success: true,
      return: returnRequest,
      message: 'Return request submitted successfully'
    });
  } catch (error: any) {
    console.error('Create return request error:', error);
    console.error('Error details:', {
      message: error.message,
      name: error.name,
      code: error.code,
      errors: error.errors,
      stack: error.stack?.substring(0, 500)
    });
    
    // Handle Mongoose validation errors
    if (error.name === 'ValidationError') {
      const validationErrors = Object.values(error.errors || {}).map((err: any) => err.message);
      res.status(400).json({ 
        error: 'Validation error',
        message: validationErrors.join(', ')
      });
      return;
    }
    
    res.status(500).json({ 
      error: 'Failed to create return request',
      message: error.message || 'Unknown error occurred'
    });
  }
};

// Get user's return requests
export const getUserReturns = async (req: Request, res: Response): Promise<void> => {
  try {
    const userId = req.user?.id;
    
    if (!userId) {
      res.status(401).json({ error: 'Unauthorized. Please log in.' });
      return;
    }

    const returns = await Return.find({ userId })
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ returns });
  } catch (error: any) {
    console.error('Get user returns error:', error);
    res.status(500).json({ 
      error: 'Failed to retrieve return requests',
      message: error.message 
    });
  }
};

// Get single return request
export const getReturnRequest = async (req: Request, res: Response): Promise<void> => {
  try {
    const { returnId } = req.params;
    const userId = req.user?.id;
    const isAdmin = req.user?.role === 'admin';

    if (!userId) {
      res.status(401).json({ error: 'Unauthorized. Please log in.' });
      return;
    }

    const query: any = { _id: returnId };
    if (!isAdmin) {
      query.userId = userId;
    }

    const returnRequest = await Return.findOne(query);

    if (!returnRequest) {
      res.status(404).json({ error: 'Return request not found' });
      return;
    }

    res.json({ return: returnRequest });
  } catch (error: any) {
    console.error('Get return request error:', error);
    res.status(500).json({ 
      error: 'Failed to retrieve return request',
      message: error.message 
    });
  }
};

// Get all return requests (Admin)
export const getAllReturns = async (req: Request, res: Response): Promise<void> => {
  try {
    const { status, page = '1', limit = '20' } = req.query;
    
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    const filter: any = {};
    if (status && Object.values(ReturnStatus).includes(status as ReturnStatus)) {
      filter.status = status;
    }

    const [returns, total] = await Promise.all([
      Return.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Return.countDocuments(filter)
    ]);

    res.json({
      returns,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error: any) {
    console.error('Get all returns error:', error);
    res.status(500).json({ 
      error: 'Failed to retrieve return requests',
      message: error.message 
    });
  }
};

// Approve return request (Admin)
export const approveReturn = async (req: Request, res: Response): Promise<void> => {
  try {
    const { returnId } = req.params;
    const { adminNotes } = req.body;

    const returnRequest = await Return.findById(returnId);
    if (!returnRequest) {
      res.status(404).json({ error: 'Return request not found' });
      return;
    }

    if (returnRequest.status !== ReturnStatus.PENDING) {
      res.status(400).json({ 
        error: `Cannot approve return request with status: ${returnRequest.status}` 
      });
      return;
    }

    // Get the order
    const order = await Order.findById(returnRequest.orderId);
    if (!order) {
      res.status(404).json({ error: 'Order not found' });
      return;
    }

    // Process refund via Stripe if payment was online
    if (order.paymentMethod === 'online' && order.paymentIntentId) {
      try {
        const stripe = getStripe();
        
        // Create refund
        const refund = await stripe.refunds.create({
          payment_intent: order.paymentIntentId,
          amount: Math.round(returnRequest.refundAmount * 100), // Convert to cents
          reason: 'requested_by_customer',
          metadata: {
            returnId: (returnRequest._id as any).toString(),
            orderId: (order._id as any).toString(),
            orderNumber: order.orderNumber
          }
        });

        // Update return request
        returnRequest.status = ReturnStatus.REFUNDED;
        returnRequest.refundId = refund.id;
        returnRequest.refundedAt = new Date();
        returnRequest.approvedAt = new Date();
        if (adminNotes) {
          returnRequest.adminNotes = adminNotes;
        }

        // Update order payment status
        order.paymentStatus = 'refunded';
        await order.save();

        await returnRequest.save();

        res.json({
          success: true,
          return: returnRequest,
          refund: {
            id: refund.id,
            amount: refund.amount / 100,
            status: refund.status
          },
          message: 'Return approved and refund processed successfully'
        });
      } catch (stripeError: any) {
        console.error('Stripe refund error:', stripeError);
        
        // If refund fails, still approve but mark as approved (not refunded)
        returnRequest.status = ReturnStatus.APPROVED;
        returnRequest.approvedAt = new Date();
        if (adminNotes) {
          returnRequest.adminNotes = adminNotes;
        }
        await returnRequest.save();

        res.status(500).json({
          error: 'Return approved but refund failed',
          message: stripeError.message,
          return: returnRequest
        });
        return;
      }
    } else {
      // For COD orders, just approve without refund
      returnRequest.status = ReturnStatus.APPROVED;
      returnRequest.approvedAt = new Date();
      if (adminNotes) {
        returnRequest.adminNotes = adminNotes;
      }
      await returnRequest.save();

      res.json({
        success: true,
        return: returnRequest,
        message: 'Return approved successfully (COD order - no refund processed)'
      });
    }

    // Restore product stock
    for (const item of returnRequest.items) {
      try {
        await Product.findByIdAndUpdate(
          item.productId,
          { $inc: { stock: item.quantity } }
        );
      } catch (stockError) {
        console.error(`Error restoring stock for product ${item.productId}:`, stockError);
        // Continue even if stock update fails
      }
    }
  } catch (error: any) {
    console.error('Approve return error:', error);
    res.status(500).json({ 
      error: 'Failed to approve return request',
      message: error.message 
    });
  }
};

// Reject return request (Admin)
export const rejectReturn = async (req: Request, res: Response): Promise<void> => {
  try {
    const { returnId } = req.params;
    const { rejectionReason } = req.body;

    if (!rejectionReason) {
      res.status(400).json({ error: 'Rejection reason is required' });
      return;
    }

    const returnRequest = await Return.findById(returnId);
    if (!returnRequest) {
      res.status(404).json({ error: 'Return request not found' });
      return;
    }

    if (returnRequest.status !== ReturnStatus.PENDING) {
      res.status(400).json({ 
        error: `Cannot reject return request with status: ${returnRequest.status}` 
      });
      return;
    }

    returnRequest.status = ReturnStatus.REJECTED;
    returnRequest.rejectionReason = rejectionReason;
    returnRequest.rejectedAt = new Date();
    await returnRequest.save();

    res.json({
      success: true,
      return: returnRequest,
      message: 'Return request rejected'
    });
  } catch (error: any) {
    console.error('Reject return error:', error);
    res.status(500).json({ 
      error: 'Failed to reject return request',
      message: error.message 
    });
  }
};

// Cancel return request (Customer)
export const cancelReturn = async (req: Request, res: Response): Promise<void> => {
  try {
    const { returnId } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({ error: 'Unauthorized. Please log in.' });
      return;
    }

    const returnRequest = await Return.findOne({ _id: returnId, userId });
    if (!returnRequest) {
      res.status(404).json({ error: 'Return request not found' });
      return;
    }

    if (returnRequest.status !== ReturnStatus.PENDING) {
      res.status(400).json({ 
        error: `Cannot cancel return request with status: ${returnRequest.status}` 
      });
      return;
    }

    returnRequest.status = ReturnStatus.CANCELLED;
    await returnRequest.save();

    res.json({
      success: true,
      return: returnRequest,
      message: 'Return request cancelled'
    });
  } catch (error: any) {
    console.error('Cancel return error:', error);
    res.status(500).json({ 
      error: 'Failed to cancel return request',
      message: error.message 
    });
  }
};


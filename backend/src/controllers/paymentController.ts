import { Request, Response } from 'express';
import Stripe from 'stripe';
import Order from '../models/Order';
import Product from '../models/Product';

// Lazy initialization of Stripe - only create when needed
const getStripe = (): Stripe => {
  const secretKey = process.env.STRIPE_SECRET_KEY;
  if (!secretKey) {
    throw new Error('STRIPE_SECRET_KEY is not configured. Please add it to your .env file.');
  }
  return new Stripe(secretKey);
};

const generateOrderNumber = () => {
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 11).toUpperCase();
  return `ORD-${timestamp}-${random}`;
};

// Create payment intent
export const createPaymentIntent = async (req: Request, res: Response) => {
  try {
    const { items, shippingAddress } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized. Please log in.' });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart items are required' });
    }

    if (!shippingAddress) {
      return res.status(400).json({ error: 'Shipping address is required' });
    }

    // Validate and calculate totals
    let subtotal = 0;
    const validatedItems = [];

    for (const item of items) {
      const productId = item.productId || item.product?._id || item.product?.id;
      const product = await Product.findOne({ _id: productId, isDeleted: { $ne: true } });
      
      if (!product) {
        return res.status(404).json({ error: `Product ${productId} not found or has been deleted` });
      }

      if (product.stock < item.quantity) {
        return res.status(400).json({ 
          error: `Insufficient stock for ${product.name}. Available: ${product.stock}` 
        });
      }

      const itemTotal = product.price * item.quantity;
      subtotal += itemTotal;

      validatedItems.push({
        productId: (product._id as any).toString(),
        productName: product.name,
        price: product.price,
        quantity: item.quantity,
        selectedSize: item.selectedSize,
        imageUrl: product.images?.[0]?.url
      });
    }

    // Calculate shipping (free in this case, but can be modified)
    const shipping = 0;
    // Calculate tax (8% example, adjust as needed)
    const tax = subtotal * 0.08;
    const total = subtotal + shipping + tax;

    // Create payment intent with Stripe
    let stripe: Stripe;
    try {
      stripe = getStripe();
    } catch (error: any) {
      return res.status(500).json({ 
        error: 'Payment service is not configured',
        message: error.message 
      });
    }

    const paymentIntent = await stripe.paymentIntents.create({
      amount: Math.round(total * 100), // Convert to cents
      currency: 'usd',
      metadata: {
        userId: userId,
        orderItems: JSON.stringify(validatedItems)
      },
      // For test mode, you can add automatic_payment_methods
      automatic_payment_methods: {
        enabled: true,
      },
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      amount: total
    });
  } catch (error: any) {
    console.error('Payment intent creation error:', error);
    res.status(500).json({ 
      error: 'Failed to create payment intent',
      message: error.message 
    });
  }
};

// Confirm payment and create order
export const confirmPayment = async (req: Request, res: Response) => {
  try {
    const { paymentIntentId, items, shippingAddress } = req.body;
    const userId = req.user?.id;

    console.log('Confirm payment request:', {
      paymentIntentId,
      userId,
      itemsCount: items?.length,
      hasShippingAddress: !!shippingAddress
    });

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized. Please log in.' });
    }

    if (!paymentIntentId) {
      return res.status(400).json({ error: 'Payment intent ID is required' });
    }

    // Retrieve payment intent from Stripe
    let stripe: Stripe;
    try {
      stripe = getStripe();
    } catch (error: any) {
      return res.status(500).json({ 
        error: 'Payment service is not configured',
        message: error.message 
      });
    }

    let paymentIntent;
    try {
      paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
    } catch (stripeError: any) {
      console.error('Stripe payment intent retrieval error:', stripeError);
      return res.status(400).json({ 
        error: 'Failed to retrieve payment intent',
        message: stripeError.message 
      });
    }

    if (!paymentIntent) {
      return res.status(404).json({ error: 'Payment intent not found' });
    }

    // Verify payment status
    if (paymentIntent.status !== 'succeeded') {
      return res.status(400).json({ 
        error: 'Payment not completed',
        status: paymentIntent.status 
      });
    }

    // Verify the payment belongs to this user (allow if metadata doesn't exist for backward compatibility)
    if (paymentIntent.metadata && paymentIntent.metadata.userId && paymentIntent.metadata.userId !== userId) {
      return res.status(403).json({ error: 'Payment intent does not belong to this user' });
    }

    // Parse order items from request body (more reliable than metadata)
    let orderItems = items;
    
    // Fallback to metadata if items not provided
    if (!orderItems || orderItems.length === 0) {
      try {
        const metadataItems = paymentIntent.metadata?.orderItems;
        if (metadataItems) {
          orderItems = JSON.parse(metadataItems);
        } else {
          return res.status(400).json({ error: 'Order items are required' });
        }
      } catch (e) {
        console.error('Error parsing order items from metadata:', e);
        return res.status(400).json({ error: 'Order items are required and invalid' });
      }
    }
    
    // Ensure orderItems is in the correct format (they should already be formatted from createPaymentIntent)
    // But handle both cases - direct format or with product object
    orderItems = orderItems.map((item: any) => ({
      productId: item.productId,
      productName: item.productName || item.product?.name || 'Product',
      price: item.price || item.product?.price || 0,
      quantity: item.quantity || 1,
      selectedSize: item.selectedSize,
      imageUrl: item.imageUrl || item.product?.images?.[0]?.url
    }));

    // Calculate totals
    let subtotal = orderItems.reduce((sum: number, item: any) => 
      sum + (item.price * item.quantity), 0);
    const shipping = 0;
    const tax = subtotal * 0.08;
    const total = subtotal + shipping + tax;

    // Update product stock
    for (const item of orderItems) {
      try {
        const product = await Product.findOne({ _id: item.productId, isDeleted: { $ne: true } });
        if (!product) {
          console.warn(`Product ${item.productId} not found or deleted, skipping stock update`);
          continue;
        }
        if (product.stock < item.quantity) {
          return res.status(400).json({ 
            error: `Insufficient stock for ${item.productName}. Available: ${product.stock}` 
          });
        }
        await Product.findByIdAndUpdate(
          item.productId,
          { $inc: { stock: -item.quantity } }
        );
      } catch (stockError: any) {
        console.error(`Error updating stock for product ${item.productId}:`, stockError);
        // Continue with order creation even if stock update fails
      }
    }

    // Create order
    console.log('Creating order with data:', {
      userId,
      itemsCount: orderItems.length,
      subtotal,
      shipping,
      tax,
      total,
      paymentIntentId,
      hasShippingAddress: !!shippingAddress
    });

    let order;
    try {
      order = await Order.create({
        userId,
        orderNumber: generateOrderNumber(), // Generate before creation
        items: orderItems,
        shippingAddress,
        subtotal,
        shipping,
        tax,
        total,
        paymentIntentId,
        paymentStatus: 'succeeded',
        orderStatus: 'pending',
        paymentMethod: 'online'
      });
      console.log('Order created successfully:', order.orderNumber);
    } catch (orderError: any) {
      console.error('Order creation failed:', orderError);
      console.error('Order error details:', {
        message: orderError.message,
        name: orderError.name,
        code: orderError.code,
        errors: orderError.errors
      });
      // If order creation fails, we should still update stock back (rollback)
      // But for now, just return the error
      throw orderError;
    }

    res.status(201).json({
      success: true,
      order: {
        id: order._id,
        orderNumber: order.orderNumber,
        total: order.total,
        status: order.orderStatus
      },
      message: 'Order placed successfully!'
    });
  } catch (error: any) {
    console.error('Order creation error:', error);
    console.error('Error details:', {
      message: error.message,
      stack: error.stack,
      name: error.name,
      code: error.code,
      errors: error.errors,
      keyPattern: error.keyPattern,
      keyValue: error.keyValue
    });
    
    // Handle specific MongoDB errors
    let errorMessage = 'Failed to create order';
    if (error.code === 11000) {
      // Duplicate key error
      errorMessage = `Duplicate order detected. Please try again.`;
    } else if (error.name === 'ValidationError') {
      // Mongoose validation error
      const validationErrors = Object.values(error.errors || {}).map((err: any) => err.message);
      errorMessage = `Validation error: ${validationErrors.join(', ')}`;
    } else if (error.message) {
      errorMessage = error.message;
    }
    
    res.status(500).json({ 
      error: errorMessage,
      ...(process.env.NODE_ENV === 'development' && { 
        details: error.message,
        code: error.code,
        name: error.name,
        errors: error.errors
      })
    });
  }
};

export const createCodOrder = async (req: Request, res: Response) => {
  try {
    const { items, shippingAddress } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized. Please log in.' });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Cart items are required' });
    }

    if (!shippingAddress) {
      return res.status(400).json({ error: 'Shipping address is required' });
    }

    const orderItems = [];
    let subtotal = 0;

    for (const item of items) {
      const productId = item.productId || item.product?._id || item.product?.id;
      const product = await Product.findOne({ _id: productId, isDeleted: { $ne: true } });

      if (!product) {
        return res.status(404).json({ error: `Product ${productId} not found or has been deleted` });
      }

      if (product.stock < item.quantity) {
        return res.status(400).json({
          error: `Insufficient stock for ${product.name}. Available: ${product.stock}`
        });
      }

      orderItems.push({
        productId: (product._id as any).toString(),
        productName: product.name,
        price: product.price,
        quantity: item.quantity,
        selectedSize: item.selectedSize,
        imageUrl: product.images?.[0]?.url
      });

      subtotal += product.price * item.quantity;
    }

    const shipping = 0;
    const tax = subtotal * 0.08;
    const total = subtotal + shipping + tax;

    for (const item of orderItems) {
      await Product.findByIdAndUpdate(
        item.productId,
        { $inc: { stock: -item.quantity } }
      );
    }

    const order = await Order.create({
      userId,
      orderNumber: generateOrderNumber(),
      items: orderItems,
      shippingAddress,
      subtotal,
      shipping,
      tax,
      total,
      paymentIntentId: `COD-${Date.now()}`,
      paymentStatus: 'pending',
      orderStatus: 'pending',
      paymentMethod: 'cod'
    });

    res.status(201).json({
      success: true,
      order: {
        id: order._id,
        orderNumber: order.orderNumber,
        total: order.total,
        status: order.orderStatus
      },
      message: 'Order placed successfully with Cash on Delivery'
    });
  } catch (error: any) {
    console.error('COD order error:', error);
    res.status(500).json({
      error: 'Failed to create COD order',
      message: error.message
    });
  }
};

// Get user orders
export const getUserOrders = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized. Please log in.' });
    }

    const orders = await Order.find({ userId })
      .sort({ createdAt: -1 })
      .limit(50);

    res.json({ orders });
  } catch (error: any) {
    console.error('Get orders error:', error);
    res.status(500).json({ 
      error: 'Failed to retrieve orders',
      message: error.message 
    });
  }
};

// Get single order
export const getOrder = async (req: Request, res: Response) => {
  try {
    const { orderId } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Unauthorized. Please log in.' });
    }

    const order = await Order.findOne({ _id: orderId, userId });

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    res.json({ order });
  } catch (error: any) {
    console.error('Get order error:', error);
    res.status(500).json({ 
      error: 'Failed to retrieve order',
      message: error.message 
    });
  }
};


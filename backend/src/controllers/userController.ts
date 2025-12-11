import { Request, Response } from 'express';
import User from '../models/User';
import Order, { IOrder } from '../models/Order';
import { sendAccountUnblockedEmail } from '../utils/emailService';

// Get all users with pagination
export const getAllUsers = async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = '1', limit = '10', search, role, isActive } = req.query;
    
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    // Build filter object
    const filterObj: any = {
      deletedAt: null // Only show non-deleted users
    };
    
    // Filter by role (customer or admin) - only filter if role is explicitly provided
    if (role && (role === 'customer' || role === 'admin')) {
      filterObj.role = role;
    }
    // If no role is specified, show all roles (don't add role filter)
    
    // Filter by active status
    if (isActive !== undefined) {
      filterObj.isActive = isActive === 'true';
    }
    
    // Search by name or email
    if (search) {
      filterObj.$or = [
        { firstName: { $regex: search, $options: 'i' } },
        { lastName: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } }
      ];
    }

    const [users, total] = await Promise.all([
      User.find(filterObj)
        .select('-password') // Exclude password
        .skip(skip)
        .limit(limitNum)
        .sort({ createdAt: -1 }),
      User.countDocuments(filterObj)
    ]);

    res.json({
      users,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error: any) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
};

// Get single user by ID with order history
export const getUserById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    const user = await User.findOne({ _id: id, deletedAt: null }).select('-password');
    
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // Only fetch order history for customer accounts
    let orders: IOrder[] = [];
    let statistics: {
      totalOrders: number;
      totalSpent: number;
      averageOrderValue: number;
    } = {
      totalOrders: 0,
      totalSpent: 0,
      averageOrderValue: 0
    };

    if (user.role === 'customer') {
      orders = await Order.find({ userId: id })
        .sort({ createdAt: -1 })
        .limit(50); // Limit to last 50 orders

      const totalOrders = await Order.countDocuments({ userId: id });
      const totalSpent = await Order.aggregate([
        { $match: { userId: id, paymentStatus: 'succeeded' } },
        { $group: { _id: null, total: { $sum: '$total' } } }
      ]);
      const totalSpentAmount = totalSpent.length > 0 ? totalSpent[0].total : 0;

      statistics = {
        totalOrders,
        totalSpent: totalSpentAmount,
        averageOrderValue: totalOrders > 0 ? totalSpentAmount / totalOrders : 0
      };
    }

    res.json({
      user,
      orders,
      statistics
    });
  } catch (error: any) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
};

// Block/Unblock user (toggle isActive)
export const toggleUserStatus = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      res.status(400).json({ error: 'isActive must be a boolean' });
      return;
    }

    // Check if user exists and is not deleted
    const existingUser = await User.findOne({ _id: id, deletedAt: null });
    if (!existingUser) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // Check if this is an unblock action (was blocked, now being activated)
    const wasBlocked = !existingUser.isActive && isActive;

    const user = await User.findByIdAndUpdate(
      id,
      { isActive },
      { new: true, runValidators: true }
    ).select('-password');

    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // Send email notification when user is unblocked
    let emailStatus = null;
    if (wasBlocked) {
      try {
        console.log(`Sending unblock notification email to: ${user.email}`);
        const emailResult = await sendAccountUnblockedEmail(
          user.email,
          `${user.firstName} ${user.lastName}`
        );
        emailStatus = emailResult;
        
        if (emailResult.success) {
          console.log(`Unblock notification email sent successfully to ${user.email}`);
        } else {
          console.warn(`Failed to send unblock notification email to ${user.email}:`, emailResult.error);
        }
      } catch (error: any) {
        // Log error but don't fail the request
        console.error('Failed to send unblock notification email:', error);
        emailStatus = { success: false, error: error.message || 'Unknown error' };
      }
    }

    res.json({
      message: `User ${isActive ? 'activated' : 'blocked'} successfully`,
      user,
      emailSent: emailStatus?.success || false,
      emailError: emailStatus?.error || null
    });
  } catch (error: any) {
    console.error('Error updating user status:', error);
    res.status(500).json({ error: 'Failed to update user status' });
  }
};

// Soft delete user
export const deleteUser = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;

    // Check if user exists and is not already deleted
    const user = await User.findOne({ _id: id, deletedAt: null });
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }

    // Prevent deleting admin users
    if (user.role === 'admin') {
      res.status(403).json({ error: 'Cannot delete admin users' });
      return;
    }

    // Soft delete user by setting deletedAt timestamp
    const deletedUser = await User.findByIdAndUpdate(
      id,
      { deletedAt: new Date(), isActive: false },
      { new: true, runValidators: true }
    ).select('-password');

    res.json({ 
      message: 'User deleted successfully',
      user: deletedUser
    });
  } catch (error: any) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
};


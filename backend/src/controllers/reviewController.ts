import { Request, Response } from 'express';
import Review, { IReview } from '../models/Review';
import Order from '../models/Order';
import Product from '../models/Product';
import User from '../models/User';

// Create a new review
export const createReview = async (req: Request, res: Response) => {
  try {
    const { productId, orderId, rating, title, comment } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    // Validation
    if (!productId || !rating || !comment) {
      return res.status(400).json({ error: 'Product ID, rating, and comment are required.' });
    }

    if (rating < 1 || rating > 5) {
      return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
    }

    if (comment.trim().length === 0) {
      return res.status(400).json({ error: 'Comment cannot be empty.' });
    }

    if (comment.length > 2000) {
      return res.status(400).json({ error: 'Comment cannot exceed 2000 characters.' });
    }

    // Check if product exists and is not deleted
    const product = await Product.findOne({ _id: productId, isDeleted: { $ne: true } });
    if (!product) {
      return res.status(404).json({ error: 'Product not found or has been deleted.' });
    }

    // Check if user already reviewed this product
    const existingReview = await Review.findOne({ userId, productId });
    if (existingReview) {
      return res.status(400).json({ error: 'You have already reviewed this product.' });
    }

    // Check if this is a verified purchase (user has ordered this product)
    let isVerifiedPurchase = false;
    if (orderId) {
      const order = await Order.findOne({
        _id: orderId,
        userId,
        'items.productId': productId,
        orderStatus: { $in: ['delivered', 'shipped'] }
      });
      isVerifiedPurchase = !!order;
    } else {
      // Check if user has any delivered order with this product
      const order = await Order.findOne({
        userId,
        'items.productId': productId,
        orderStatus: { $in: ['delivered', 'shipped'] }
      });
      isVerifiedPurchase = !!order;
    }

    // Create review
    const review = await Review.create({
      userId,
      productId,
      orderId: orderId || undefined,
      rating,
      title: title?.trim() || undefined,
      comment: comment.trim(),
      isVerifiedPurchase
    });

    // Populate user info for response
    const user = await User.findById(userId).select('firstName lastName email');
    const reviewWithUser = {
      ...review.toObject(),
      user: user ? {
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email
      } : null
    };

    res.status(201).json({
      message: 'Review created successfully.',
      review: reviewWithUser
    });
  } catch (error: any) {
    console.error('Error creating review:', error);
    if (error.code === 11000) {
      return res.status(400).json({ error: 'You have already reviewed this product.' });
    }
    res.status(500).json({ error: 'Failed to create review. Please try again.' });
  }
};

// Get reviews for a product
export const getProductReviews = async (req: Request, res: Response) => {
  try {
    const { productId } = req.params;
    const { page = '1', limit = '10', sort = 'newest' } = req.query;

    const pageNum = parseInt(page as string, 10);
    const limitNum = parseInt(limit as string, 10);
    const skip = (pageNum - 1) * limitNum;

    // Sort options
    let sortOption: any = { createdAt: -1 }; // Default: newest first
    if (sort === 'oldest') {
      sortOption = { createdAt: 1 };
    } else if (sort === 'highest') {
      sortOption = { rating: -1, createdAt: -1 };
    } else if (sort === 'lowest') {
      sortOption = { rating: 1, createdAt: -1 };
    } else if (sort === 'helpful') {
      sortOption = { helpfulCount: -1, createdAt: -1 };
    }

    // Get reviews
    const reviews = await Review.find({
      productId,
      isVisible: true
    })
      .sort(sortOption)
      .skip(skip)
      .limit(limitNum)
      .lean();

    // Populate user info
    const reviewsWithUsers = await Promise.all(
      reviews.map(async (review) => {
        const user = await User.findById(review.userId).select('firstName lastName email');
        return {
          ...review,
          user: user ? {
            firstName: user.firstName,
            lastName: user.lastName,
            email: user.email
          } : null
        };
      })
    );

    // Get total count and average rating
    const totalReviews = await Review.countDocuments({ productId, isVisible: true });
    const ratingStats = await Review.aggregate([
      { $match: { productId, isVisible: true } },
      {
        $group: {
          _id: null,
          averageRating: { $avg: '$rating' },
          ratingCounts: {
            $push: '$rating'
          }
        }
      }
    ]);

    const averageRating = ratingStats.length > 0 ? ratingStats[0].averageRating : 0;
    const ratingCounts = ratingStats.length > 0
      ? ratingStats[0].ratingCounts.reduce((acc: any, rating: number) => {
          acc[rating] = (acc[rating] || 0) + 1;
          return acc;
        }, {})
      : { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

    res.json({
      reviews: reviewsWithUsers,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total: totalReviews,
        pages: Math.ceil(totalReviews / limitNum)
      },
      stats: {
        averageRating: Math.round(averageRating * 10) / 10,
        totalReviews,
        ratingCounts: {
          5: ratingCounts[5] || 0,
          4: ratingCounts[4] || 0,
          3: ratingCounts[3] || 0,
          2: ratingCounts[2] || 0,
          1: ratingCounts[1] || 0
        }
      }
    });
  } catch (error) {
    console.error('Error fetching product reviews:', error);
    res.status(500).json({ error: 'Failed to fetch reviews. Please try again.' });
  }
};

// Get reviews by user
export const getUserReviews = async (req: Request, res: Response) => {
  try {
    const userId = req.user?.id;
    const targetUserId = req.params.userId || userId;

    if (!targetUserId) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    // Users can only see their own reviews unless they're viewing public profile (for now, only own reviews)
    if (targetUserId !== userId && req.user?.role !== 'admin') {
      return res.status(403).json({ error: 'Access denied.' });
    }

    const reviews = await Review.find({ userId: targetUserId, isVisible: true })
      .sort({ createdAt: -1 })
      .lean();

    // Populate product info (include deleted products for historical reviews)
    const reviewsWithProducts = await Promise.all(
      reviews.map(async (review) => {
        const product = await Product.findById(review.productId).select('name images isDeleted');
        return {
          ...review,
          product: product ? {
            name: product.name,
            imageUrl: product.images?.find((img: any) => img.isPrimary)?.url || product.images?.[0]?.url,
            isDeleted: product.isDeleted
          } : null
        };
      })
    );

    res.json({
      reviews: reviewsWithProducts
    });
  } catch (error) {
    console.error('Error fetching user reviews:', error);
    res.status(500).json({ error: 'Failed to fetch reviews. Please try again.' });
  }
};

// Update a review
export const updateReview = async (req: Request, res: Response) => {
  try {
    const { reviewId } = req.params;
    const { rating, title, comment } = req.body;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ error: 'Review not found.' });
    }

    // Check ownership or admin role
    if (review.userId !== userId && req.user?.role !== 'admin') {
      return res.status(403).json({ error: 'You do not have permission to update this review.' });
    }

    // Update fields
    if (rating !== undefined) {
      if (rating < 1 || rating > 5) {
        return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
      }
      review.rating = rating;
    }

    if (title !== undefined) {
      review.title = title?.trim() || undefined;
    }

    if (comment !== undefined) {
      if (comment.trim().length === 0) {
        return res.status(400).json({ error: 'Comment cannot be empty.' });
      }
      if (comment.length > 2000) {
        return res.status(400).json({ error: 'Comment cannot exceed 2000 characters.' });
      }
      review.comment = comment.trim();
    }

    await review.save();

    // Populate user info
    const user = await User.findById(review.userId).select('firstName lastName email');
    const reviewWithUser = {
      ...review.toObject(),
      user: user ? {
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email
      } : null
    };

    res.json({
      message: 'Review updated successfully.',
      review: reviewWithUser
    });
  } catch (error) {
    console.error('Error updating review:', error);
    res.status(500).json({ error: 'Failed to update review. Please try again.' });
  }
};

// Delete a review
export const deleteReview = async (req: Request, res: Response) => {
  try {
    const { reviewId } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    const review = await Review.findById(reviewId);
    if (!review) {
      return res.status(404).json({ error: 'Review not found.' });
    }

    // Check ownership or admin role
    if (review.userId !== userId && req.user?.role !== 'admin') {
      return res.status(403).json({ error: 'You do not have permission to delete this review.' });
    }

    await Review.findByIdAndDelete(reviewId);

    res.json({
      message: 'Review deleted successfully.'
    });
  } catch (error) {
    console.error('Error deleting review:', error);
    res.status(500).json({ error: 'Failed to delete review. Please try again.' });
  }
};

// Check if user can review a product
export const checkCanReview = async (req: Request, res: Response) => {
  try {
    const { productId } = req.params;
    const userId = req.user?.id;

    if (!userId) {
      return res.status(401).json({ error: 'Authentication required.' });
    }

    // Check if user already reviewed
    const existingReview = await Review.findOne({ userId, productId });
    if (existingReview) {
      return res.json({
        canReview: false,
        reason: 'already_reviewed',
        existingReviewId: existingReview._id
      });
    }

    // Check if user has purchased the product
    const order = await Order.findOne({
      userId,
      'items.productId': productId,
      orderStatus: { $in: ['delivered', 'shipped'] }
    });

    res.json({
      canReview: true,
      hasPurchased: !!order,
      orderId: order?._id
    });
  } catch (error) {
    console.error('Error checking review eligibility:', error);
    res.status(500).json({ error: 'Failed to check review eligibility. Please try again.' });
  }
};


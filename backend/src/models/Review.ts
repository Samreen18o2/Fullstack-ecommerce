import mongoose, { Document, Schema } from 'mongoose';

export interface IReview extends Document {
  userId: string;
  productId: string;
  orderId?: string; // Optional: link to order if review was left from order
  rating: number; // 1-5 stars
  title?: string;
  comment: string;
  isVerifiedPurchase: boolean; // Whether the user actually purchased the product
  helpfulCount: number; // Number of helpful votes
  isVisible: boolean; // Admin can hide reviews
  createdAt: Date;
  updatedAt: Date;
}

const reviewSchema = new Schema<IReview>({
  userId: {
    type: String,
    required: true,
    index: true
  },
  productId: {
    type: String,
    required: true,
    index: true
  },
  orderId: {
    type: String,
    index: true
  },
  rating: {
    type: Number,
    required: true,
    min: 1,
    max: 5,
    index: true
  },
  title: {
    type: String,
    maxlength: [200, 'Title cannot exceed 200 characters'],
    trim: true
  },
  comment: {
    type: String,
    required: [true, 'Comment is required'],
    maxlength: [2000, 'Comment cannot exceed 2000 characters'],
    trim: true
  },
  isVerifiedPurchase: {
    type: Boolean,
    default: false,
    index: true
  },
  helpfulCount: {
    type: Number,
    default: 0
  },
  isVisible: {
    type: Boolean,
    default: true,
    index: true
  }
}, {
  timestamps: true
});

// Compound index to prevent duplicate reviews from same user for same product
reviewSchema.index({ userId: 1, productId: 1 }, { unique: true });

export default mongoose.model<IReview>('Review', reviewSchema);


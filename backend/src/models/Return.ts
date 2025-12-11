import mongoose, { Document, Schema } from 'mongoose';

export enum ReturnStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
  REFUNDED = 'refunded',
  CANCELLED = 'cancelled'
}

export enum ReturnReason {
  DEFECTIVE = 'defective',
  WRONG_ITEM = 'wrong_item',
  NOT_AS_DESCRIBED = 'not_as_described',
  DAMAGED = 'damaged',
  SIZE_ISSUE = 'size_issue',
  OTHER = 'other'
}

export interface IReturnItem {
  productId: string;
  productName: string;
  quantity: number;
  price: number;
  reason: ReturnReason;
  selectedSize?: string;
}

export interface IReturn extends Document {
  userId: string;
  orderId: string;
  orderNumber: string;
  returnNumber: string;
  items: IReturnItem[];
  reason: ReturnReason;
  reasonDetails?: string;
  status: ReturnStatus;
  refundAmount: number;
  refundId?: string; // Stripe refund ID
  adminNotes?: string;
  rejectionReason?: string;
  requestedAt: Date;
  approvedAt?: Date;
  rejectedAt?: Date;
  refundedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const returnItemSchema = new Schema<IReturnItem>({
  productId: { type: String, required: true },
  productName: { type: String, required: true },
  quantity: { type: Number, required: true },
  price: { type: Number, required: true },
  reason: { 
    type: String, 
    enum: Object.values(ReturnReason),
    required: true 
  },
  selectedSize: { type: String }
}, { _id: false });

const returnSchema = new Schema<IReturn>({
  userId: {
    type: String,
    required: true,
    index: true
  },
  orderId: {
    type: String,
    required: true,
    index: true
  },
  orderNumber: {
    type: String,
    required: true
  },
  returnNumber: {
    type: String,
    required: false, // Auto-generated in pre-save hook
    unique: true,
    sparse: true, // Allow null/undefined for uniqueness check
    index: true
  },
  items: {
    type: [returnItemSchema],
    required: true
  },
  reason: {
    type: String,
    enum: Object.values(ReturnReason),
    required: true
  },
  reasonDetails: {
    type: String,
    maxlength: 1000
  },
  status: {
    type: String,
    enum: Object.values(ReturnStatus),
    default: ReturnStatus.PENDING,
    index: true
  },
  refundAmount: {
    type: Number,
    required: true
  },
  refundId: {
    type: String
  },
  adminNotes: {
    type: String,
    maxlength: 500
  },
  rejectionReason: {
    type: String,
    maxlength: 500
  },
  requestedAt: {
    type: Date,
    default: Date.now
  },
  approvedAt: {
    type: Date
  },
  rejectedAt: {
    type: Date
  },
  refundedAt: {
    type: Date
  }
}, {
  timestamps: true
});

// Generate return number before saving
returnSchema.pre('save', async function(next) {
  if (!this.returnNumber) {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 11).toUpperCase();
    this.returnNumber = `RET-${timestamp}-${random}`;
  }
  next();
});

export default mongoose.model<IReturn>('Return', returnSchema);


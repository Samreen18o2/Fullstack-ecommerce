import mongoose, { Document, Schema } from 'mongoose';

export interface IProductImage extends Document {
  url: string;
  alt?: string;
  isPrimary: boolean;
}

const productImageSchema = new Schema<IProductImage>({
  url: { 
    type: String, 
    required: true 
  },
  alt: { 
    type: String 
  },
  isPrimary: { 
    type: Boolean, 
    default: false 
  }
}, {
  timestamps: false
});

export default mongoose.model<IProductImage>('ProductImage', productImageSchema);

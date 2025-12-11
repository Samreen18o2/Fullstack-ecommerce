import mongoose, { Document, Schema } from 'mongoose';
import { IProductImage } from './ProductImage';

export enum Category {
  SHIRT = 'SHIRT',
  PANTS = 'PANTS',
  BAGS = 'BAGS',
  PERFUMES = 'PERFUMES'
}

export interface IProduct extends Document {
  name: string;
  description?: string;
  price: number;
  category: Category;
  brand?: string;
  size?: string;
  color?: string;
  material?: string;
  stock: number;
  isActive: boolean;
  isDeleted: boolean;
  deletedAt?: Date;
  images: IProductImage[];
  createdAt: Date;
  updatedAt: Date;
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

const productSchema = new Schema<IProduct>({
  name: { 
    type: String, 
    required: true 
  },
  description: { 
    type: String 
  },
  price: { 
    type: Number, 
    required: true 
  },
  category: { 
    type: String, 
    enum: Object.values(Category),
    required: true 
  },
  brand: { 
    type: String 
  },
  size: { 
    type: String 
  },
  color: { 
    type: String 
  },
  material: { 
    type: String 
  },
  stock: { 
    type: Number, 
    default: 0 
  },
  isActive: { 
    type: Boolean, 
    default: true 
  },
  isDeleted: {
    type: Boolean,
    default: false
  },
  deletedAt: {
    type: Date
  },
  images: [productImageSchema]
}, {
  timestamps: true
});

export default mongoose.model<IProduct>('Product', productSchema);

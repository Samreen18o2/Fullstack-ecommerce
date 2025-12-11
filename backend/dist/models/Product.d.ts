import mongoose, { Document } from 'mongoose';
import { IProductImage } from './ProductImage';
export declare enum Category {
    SHIRT = "SHIRT",
    PANTS = "PANTS",
    BAGS = "BAGS",
    PERFUMES = "PERFUMES"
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
    images: IProductImage[];
    createdAt: Date;
    updatedAt: Date;
}
declare const _default: mongoose.Model<IProduct, {}, {}, {}, mongoose.Document<unknown, {}, IProduct, {}, {}> & IProduct & Required<{
    _id: unknown;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=Product.d.ts.map
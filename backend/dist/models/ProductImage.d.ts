import mongoose, { Document } from 'mongoose';
export interface IProductImage extends Document {
    url: string;
    alt?: string;
    isPrimary: boolean;
}
declare const _default: mongoose.Model<IProductImage, {}, {}, {}, mongoose.Document<unknown, {}, IProductImage, {}, {}> & IProductImage & Required<{
    _id: unknown;
}> & {
    __v: number;
}, any>;
export default _default;
//# sourceMappingURL=ProductImage.d.ts.map
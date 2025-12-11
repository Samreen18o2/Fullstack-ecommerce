export enum Category {
  SHIRT = 'SHIRT',
  PANTS = 'PANTS',
  BAGS = 'BAGS',
  PERFUMES = 'PERFUMES'
}

export interface ProductImage {
  url: string;
  alt?: string;
  isPrimary: boolean;
}

export interface Product {
  _id: string;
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
  images: ProductImage[];
  createdAt: string;
  updatedAt: string;
}

export interface ProductsResponse {
  products: Product[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    pages: number;
  };
}

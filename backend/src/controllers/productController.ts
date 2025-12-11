import { Request, Response } from 'express';
import Product, { IProduct, Category } from '../models/Product';

export const getAllProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = '1', limit = '10', category, search, filter } = req.query;
    
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    // Build filter object
    const filterObj: any = {
      isDeleted: { $ne: true } // Exclude soft-deleted products by default
    };
    
    if (category && Object.values(Category).includes(category as Category)) {
      filterObj.category = category;
    }
    
    if (search) {
      filterObj.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { brand: { $regex: search, $options: 'i' } }
      ];
    }

    // Handle stock filters
    if (filter === 'low-stock') {
      filterObj.stock = { $lt: 10 };
    } else if (filter === 'out-of-stock') {
      filterObj.stock = { $eq: 0 };
    } else if (filter === 'in-stock') {
      filterObj.stock = { $gte: 10 };
    }

    const [products, total] = await Promise.all([
      Product.find(filterObj)
        .skip(skip)
        .limit(limitNum)
        .sort({ createdAt: -1 }),
      Product.countDocuments(filterObj)
    ]);

    res.json({
      products,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Error fetching products:', error);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
};

export const getProductById = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    
    const product = await Product.findOne({ _id: id, isDeleted: { $ne: true } });
    
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    res.json(product);
  } catch (error) {
    console.error('Error fetching product:', error);
    res.status(500).json({ error: 'Failed to fetch product' });
  }
};

export const createProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const {
      name,
      description,
      price,
      category,
      brand,
      size,
      color,
      material,
      stock,
      images
    } = req.body;

    if (!name || !price || !category) {
      res.status(400).json({ error: 'Name, price, and category are required' });
      return;
    }

    const product = new Product({
      name,
      description,
      price: parseFloat(price),
      category: category as Category,
      brand,
      size,
      color,
      material,
      stock: parseInt(stock) || 0,
      images: images?.map((image: any, index: number) => ({
        url: image.url,
        alt: image.alt,
        isPrimary: index === 0
      })) || []
    });

    const savedProduct = await product.save();
    res.status(201).json(savedProduct);
  } catch (error) {
    console.error('Error creating product:', error);
    res.status(500).json({ error: 'Failed to create product' });
  }
};

export const updateProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const {
      name,
      description,
      price,
      category,
      brand,
      size,
      color,
      material,
      stock,
      isActive,
      images
    } = req.body;

    const updateData: any = {};
    
    if (name !== undefined) updateData.name = name;
    if (description !== undefined) updateData.description = description;
    if (price !== undefined) updateData.price = parseFloat(price);
    if (category !== undefined) updateData.category = category as Category;
    if (brand !== undefined) updateData.brand = brand;
    if (size !== undefined) updateData.size = size;
    if (color !== undefined) updateData.color = color;
    if (material !== undefined) updateData.material = material;
    if (stock !== undefined) updateData.stock = parseInt(stock);
    if (isActive !== undefined) updateData.isActive = isActive;
    if (images !== undefined) {
      updateData.images = images.map((image: any, index: number) => ({
        url: image.url,
        alt: image.alt,
        isPrimary: index === 0
      }));
    }

    const product = await Product.findOneAndUpdate(
      { _id: id, isDeleted: { $ne: true } },
      updateData,
      { new: true, runValidators: true }
    );

    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    res.json(product);
  } catch (error) {
    console.error('Error updating product:', error);
    res.status(500).json({ error: 'Failed to update product' });
  }
};

export const deleteProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    
    // Soft delete: mark as deleted instead of removing from database
    const product = await Product.findByIdAndUpdate(
      id,
      { 
        isDeleted: true,
        deletedAt: new Date(),
        isActive: false // Also deactivate the product
      },
      { new: true }
    );
    
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    res.json({ message: 'Product deleted successfully' });
  } catch (error) {
    console.error('Error deleting product:', error);
    res.status(500).json({ error: 'Failed to delete product' });
  }
};

export const bulkDeleteProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      res.status(400).json({ error: 'Product IDs array is required' });
      return;
    }

    const result = await Product.updateMany(
      { _id: { $in: ids } },
      { 
        isDeleted: true,
        deletedAt: new Date(),
        isActive: false
      }
    );

    res.json({ 
      message: `Successfully deleted ${result.modifiedCount} product(s)`,
      deletedCount: result.modifiedCount
    });
  } catch (error) {
    console.error('Error bulk deleting products:', error);
    res.status(500).json({ error: 'Failed to delete products' });
  }
};

export const restoreProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    
    const product = await Product.findByIdAndUpdate(
      id,
      { 
        isDeleted: false,
        $unset: { deletedAt: 1 },
        isActive: true // Reactivate the product when restored
      },
      { new: true }
    );
    
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    res.json({ 
      message: 'Product restored successfully',
      product
    });
  } catch (error) {
    console.error('Error restoring product:', error);
    res.status(500).json({ error: 'Failed to restore product' });
  }
};

export const bulkRestoreProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      res.status(400).json({ error: 'Product IDs array is required' });
      return;
    }

    const result = await Product.updateMany(
      { _id: { $in: ids } },
      { 
        isDeleted: false,
        $unset: { deletedAt: 1 },
        isActive: true
      }
    );

    res.json({ 
      message: `Successfully restored ${result.modifiedCount} product(s)`,
      restoredCount: result.modifiedCount
    });
  } catch (error) {
    console.error('Error bulk restoring products:', error);
    res.status(500).json({ error: 'Failed to restore products' });
  }
};

export const getDeletedProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const { page = '1', limit = '10', category, search } = req.query;
    
    const pageNum = parseInt(page as string);
    const limitNum = parseInt(limit as string);
    const skip = (pageNum - 1) * limitNum;

    // Build filter object for deleted products
    const filterObj: any = {
      isDeleted: true
    };
    
    if (category && Object.values(Category).includes(category as Category)) {
      filterObj.category = category;
    }
    
    if (search) {
      filterObj.$or = [
        { name: { $regex: search, $options: 'i' } },
        { description: { $regex: search, $options: 'i' } },
        { brand: { $regex: search, $options: 'i' } }
      ];
    }

    const [products, total] = await Promise.all([
      Product.find(filterObj)
        .skip(skip)
        .limit(limitNum)
        .sort({ deletedAt: -1 }),
      Product.countDocuments(filterObj)
    ]);

    res.json({
      products,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });
  } catch (error) {
    console.error('Error fetching deleted products:', error);
    res.status(500).json({ error: 'Failed to fetch deleted products' });
  }
};

export const permanentDeleteProduct = async (req: Request, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    
    // Permanently delete the product from database
    const product = await Product.findByIdAndDelete(id);
    
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    res.json({ message: 'Product permanently deleted' });
  } catch (error) {
    console.error('Error permanently deleting product:', error);
    res.status(500).json({ error: 'Failed to permanently delete product' });
  }
};

export const bulkPermanentDeleteProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const { ids } = req.body;

    if (!Array.isArray(ids) || ids.length === 0) {
      res.status(400).json({ error: 'Product IDs array is required' });
      return;
    }

    const result = await Product.deleteMany({ _id: { $in: ids } });

    res.json({ 
      message: `Successfully permanently deleted ${result.deletedCount} product(s)`,
      deletedCount: result.deletedCount
    });
  } catch (error) {
    console.error('Error bulk permanently deleting products:', error);
    res.status(500).json({ error: 'Failed to permanently delete products' });
  }
};

export const importProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const { products } = req.body;

    if (!Array.isArray(products) || products.length === 0) {
      res.status(400).json({ error: 'Products array is required and must not be empty' });
      return;
    }

    const results = {
      success: 0,
      failed: 0,
      errors: [] as Array<{ row: number; error: string }>
    };

    for (let i = 0; i < products.length; i++) {
      const productData = products[i];
      
      try {
        // Validate required fields
        if (!productData.name || !productData.price || !productData.category) {
          results.failed++;
          results.errors.push({
            row: i + 2, // +2 because row 1 is header, and arrays are 0-indexed
            error: 'Missing required fields: name, price, or category'
          });
          continue;
        }

        // Validate category
        if (!Object.values(Category).includes(productData.category as Category)) {
          results.failed++;
          results.errors.push({
            row: i + 2,
            error: `Invalid category: ${productData.category}. Must be one of: ${Object.values(Category).join(', ')}`
          });
          continue;
        }

        // Validate price
        const price = parseFloat(productData.price);
        if (isNaN(price) || price < 0) {
          results.failed++;
          results.errors.push({
            row: i + 2,
            error: `Invalid price: ${productData.price}`
          });
          continue;
        }

        // Validate stock
        const stock = productData.stock ? parseInt(productData.stock) : 0;
        if (isNaN(stock) || stock < 0) {
          results.failed++;
          results.errors.push({
            row: i + 2,
            error: `Invalid stock: ${productData.stock}`
          });
          continue;
        }

        // Parse images if provided (comma-separated URLs or JSON array)
        let images: any[] = [];
        if (productData.images) {
          try {
            if (typeof productData.images === 'string') {
              // Try to parse as JSON first
              try {
                images = JSON.parse(productData.images);
              } catch {
                // If not JSON, treat as comma-separated URLs
                images = productData.images.split(',').map((url: string, index: number) => ({
                  url: url.trim(),
                  alt: productData.name,
                  isPrimary: index === 0
                }));
              }
            } else if (Array.isArray(productData.images)) {
              images = productData.images;
            }
          } catch (error) {
            // If image parsing fails, continue without images
            images = [];
          }
        }

        // Create product
        const product = new Product({
          name: productData.name.trim(),
          description: productData.description?.trim() || '',
          price,
          category: productData.category as Category,
          brand: productData.brand?.trim() || undefined,
          size: productData.size?.trim() || undefined,
          color: productData.color?.trim() || undefined,
          material: productData.material?.trim() || undefined,
          stock,
          isActive: productData.isActive !== undefined ? Boolean(productData.isActive) : true,
          images: images.map((image, index) => ({
            url: typeof image === 'string' ? image : image.url,
            alt: typeof image === 'string' ? productData.name : (image.alt || productData.name),
            isPrimary: index === 0
          }))
        });

        await product.save();
        results.success++;
      } catch (error: any) {
        results.failed++;
        results.errors.push({
          row: i + 2,
          error: error.message || 'Failed to create product'
        });
      }
    }

    res.json({
      message: `Import completed: ${results.success} successful, ${results.failed} failed`,
      results
    });
  } catch (error) {
    console.error('Error importing products:', error);
    res.status(500).json({ error: 'Failed to import products' });
  }
};

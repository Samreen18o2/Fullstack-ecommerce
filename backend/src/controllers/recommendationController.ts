import { Request, Response } from 'express';
import Product from '../models/Product';
import Order from '../models/Order';
import Review from '../models/Review';

/**
 * Get related products based on category, brand, and similar attributes
 */
export const getRelatedProducts = async (req: Request, res: Response): Promise<void> => {
  try {
    const { productId, limit = 8 } = req.query;
    
    if (!productId) {
      res.status(400).json({ error: 'Product ID is required' });
      return;
    }

    const product = await Product.findOne({ _id: productId, isDeleted: { $ne: true } });
    
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    // Build query for related products
    const query: any = {
      _id: { $ne: productId },
      isDeleted: { $ne: true },
      isActive: true,
      stock: { $gt: 0 }
    };

    // Find products in same category first
    const relatedProducts = await Product.find({
      ...query,
      category: product.category
    })
    .limit(parseInt(limit as string))
    .sort({ createdAt: -1 });

    // If we need more products, add products with same brand
    if (relatedProducts.length < parseInt(limit as string) && product.brand) {
      const brandProducts = await Product.find({
        ...query,
        brand: product.brand,
        _id: { $nin: [...relatedProducts.map(p => p._id), productId] }
      })
      .limit(parseInt(limit as string) - relatedProducts.length)
      .sort({ createdAt: -1 });
      
      relatedProducts.push(...brandProducts);
    }

    // If still need more, add products with similar attributes
    if (relatedProducts.length < parseInt(limit as string)) {
      const similarProducts = await Product.find({
        ...query,
        _id: { $nin: [...relatedProducts.map(p => p._id), productId] },
        $or: [
          ...(product.color ? [{ color: product.color }] : []),
          ...(product.material ? [{ material: product.material }] : []),
          ...(product.size ? [{ size: product.size }] : [])
        ]
      })
      .limit(parseInt(limit as string) - relatedProducts.length)
      .sort({ createdAt: -1 });
      
      relatedProducts.push(...similarProducts);
    }

    res.json({ products: relatedProducts });
  } catch (error) {
    console.error('Error fetching related products:', error);
    res.status(500).json({ error: 'Failed to fetch related products' });
  }
};

/**
 * Get frequently bought together products based on order history
 */
export const getFrequentlyBoughtTogether = async (req: Request, res: Response): Promise<void> => {
  try {
    const { productId, limit = 6 } = req.query;
    
    if (!productId) {
      res.status(400).json({ error: 'Product ID is required' });
      return;
    }

    // Find all orders that contain this product
    const ordersWithProduct = await Order.find({
      'items.productId': productId,
      orderStatus: { $in: ['delivered', 'shipped', 'processing'] }
    });

    if (ordersWithProduct.length === 0) {
      // Fallback to related products if no order data
      const product = await Product.findOne({ _id: productId, isDeleted: { $ne: true } });
      if (product) {
        const fallback = await Product.find({
          _id: { $ne: productId },
          category: product.category,
          isDeleted: { $ne: true },
          isActive: true,
          stock: { $gt: 0 }
        })
        .limit(parseInt(limit as string))
        .sort({ createdAt: -1 });
        
        res.json({ products: fallback });
        return;
      }
      res.json({ products: [] });
      return;
    }

    // Count how often each product appears together with the requested product
    const productCounts: { [key: string]: number } = {};
    
    ordersWithProduct.forEach(order => {
      order.items.forEach(item => {
        const itemProductId = item.productId.toString();
        if (itemProductId !== productId) {
          productCounts[itemProductId] = (productCounts[itemProductId] || 0) + item.quantity;
        }
      });
    });

    // Sort by frequency and get top products
    const sortedProductIds = Object.entries(productCounts)
      .sort(([, a], [, b]) => b - a)
      .slice(0, parseInt(limit as string))
      .map(([productId]) => productId);

    if (sortedProductIds.length === 0) {
      res.json({ products: [] });
      return;
    }

    // Fetch the actual products
    const products = await Product.find({
      _id: { $in: sortedProductIds },
      isDeleted: { $ne: true },
      isActive: true,
      stock: { $gt: 0 }
    });

    // Sort products to match the frequency order
    const productMap = new Map(products.map(p => [(p._id as any).toString(), p]));
    const orderedProducts = sortedProductIds
      .map(id => productMap.get(id))
      .filter((p): p is any => p !== undefined);

    res.json({ products: orderedProducts });
  } catch (error) {
    console.error('Error fetching frequently bought together products:', error);
    res.status(500).json({ error: 'Failed to fetch frequently bought together products' });
  }
};

/**
 * Get personalized recommendations for a user
 */
export const getRecommendedForYou = async (req: Request, res: Response): Promise<void> => {
  try {
    const { userId, limit = 8 } = req.query;
    
    if (!userId) {
      res.status(400).json({ error: 'User ID is required' });
      return;
    }

    // Get user's order history
    const userOrders = await Order.find({
      userId: userId as string,
      orderStatus: { $in: ['delivered', 'shipped', 'processing'] }
    }).sort({ createdAt: -1 }).limit(10);

    // Get user's reviewed products
    const userReviews = await Review.find({
      userId: userId as string
    }).select('productId').limit(20);

    const reviewedProductIds = userReviews.map(r => r.productId);

    if (userOrders.length === 0 && reviewedProductIds.length === 0) {
      // If no history, return popular products (by reviews)
      const popularProducts = await Review.aggregate([
        { $match: { isVisible: true } },
        { $group: { _id: '$productId', avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
        { $match: { count: { $gte: 2 } } },
        { $sort: { avgRating: -1, count: -1 } },
        { $limit: parseInt(limit as string) }
      ]);

      const popularProductIds = popularProducts.map(p => p._id);
      
      const products = await Product.find({
        _id: { $in: popularProductIds },
        isDeleted: { $ne: true },
        isActive: true,
        stock: { $gt: 0 }
      }).limit(parseInt(limit as string));

      res.json({ products });
      return;
    }

    // Collect categories and brands from user's purchase history
    const purchasedProductIds: string[] = [];
    userOrders.forEach(order => {
      order.items.forEach(item => {
        if (!purchasedProductIds.includes(item.productId)) {
          purchasedProductIds.push(item.productId);
        }
      });
    });

    const purchasedProducts = await Product.find({
      _id: { $in: purchasedProductIds }
    }).select('category brand');

    const preferredCategories: { [key: string]: number } = {};
    const preferredBrands: { [key: string]: number } = {};

    purchasedProducts.forEach(product => {
      preferredCategories[product.category] = (preferredCategories[product.category] || 0) + 1;
      if (product.brand) {
        preferredBrands[product.brand] = (preferredBrands[product.brand] || 0) + 1;
      }
    });

    // Find products in preferred categories/brands that user hasn't purchased
    const excludeIds = [...purchasedProductIds, ...reviewedProductIds];
    
    const query: any = {
      _id: { $nin: excludeIds },
      isDeleted: { $ne: true },
      isActive: true,
      stock: { $gt: 0 }
    };

    // Prioritize preferred categories
    const topCategory = Object.entries(preferredCategories)
      .sort(([, a], [, b]) => b - a)[0]?.[0];
    
    if (topCategory) {
      query.category = topCategory;
    }

    let recommendedProducts = await Product.find(query)
      .limit(parseInt(limit as string))
      .sort({ createdAt: -1 });

    // If we need more, add products from other preferred categories
    if (recommendedProducts.length < parseInt(limit as string)) {
      const otherCategories = Object.keys(preferredCategories)
        .filter(cat => cat !== topCategory)
        .slice(0, 2);

      const additionalProducts = await Product.find({
        _id: { $nin: [...excludeIds, ...recommendedProducts.map(p => p._id)] },
        category: { $in: otherCategories },
        isDeleted: { $ne: true },
        isActive: true,
        stock: { $gt: 0 }
      })
      .limit(parseInt(limit as string) - recommendedProducts.length)
      .sort({ createdAt: -1 });

      recommendedProducts.push(...additionalProducts);
    }

    // If still need more, add products with preferred brands
    if (recommendedProducts.length < parseInt(limit as string)) {
      const topBrand = Object.entries(preferredBrands)
        .sort(([, a], [, b]) => b - a)[0]?.[0];

      if (topBrand) {
        const brandProducts = await Product.find({
          _id: { $nin: [...excludeIds, ...recommendedProducts.map(p => p._id)] },
          brand: topBrand,
          isDeleted: { $ne: true },
          isActive: true,
          stock: { $gt: 0 }
        })
        .limit(parseInt(limit as string) - recommendedProducts.length)
        .sort({ createdAt: -1 });

        recommendedProducts.push(...brandProducts);
      }
    }

    res.json({ products: recommendedProducts });
  } catch (error) {
    console.error('Error fetching recommended products:', error);
    res.status(500).json({ error: 'Failed to fetch recommended products' });
  }
};

/**
 * Get products that people also viewed
 * This is a simplified version - in production, you'd track view events
 */
export const getPeopleAlsoViewed = async (req: Request, res: Response): Promise<void> => {
  try {
    const { productId, limit = 8 } = req.query;
    
    if (!productId) {
      res.status(400).json({ error: 'Product ID is required' });
      return;
    }

    const product = await Product.findOne({ _id: productId, isDeleted: { $ne: true } });
    
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }

    // Strategy: Find products that were reviewed around the same time
    // or products in the same category with good ratings
    const recentReviews = await Review.find({
      productId: { $ne: productId },
      isVisible: true
    })
    .sort({ createdAt: -1 })
    .limit(50)
    .select('productId');

    const reviewedProductIds = [...new Set(recentReviews.map(r => r.productId.toString()))];

    // Get products with reviews in same category
    const filteredProductIds = reviewedProductIds.filter(id => id !== productId);
    const productsWithReviews = await Product.find({
      _id: { $in: filteredProductIds },
      category: product.category,
      isDeleted: { $ne: true },
      isActive: true,
      stock: { $gt: 0 }
    })
    .limit(parseInt(limit as string))
    .sort({ createdAt: -1 });

    // If we need more, add other products from same category
    if (productsWithReviews.length < parseInt(limit as string)) {
      const additionalProducts = await Product.find({
        _id: { $nin: [...productsWithReviews.map(p => p._id), productId] },
        category: product.category,
        isDeleted: { $ne: true },
        isActive: true,
        stock: { $gt: 0 }
      })
      .limit(parseInt(limit as string) - productsWithReviews.length)
      .sort({ createdAt: -1 });

      productsWithReviews.push(...additionalProducts);
    }

    res.json({ products: productsWithReviews });
  } catch (error) {
    console.error('Error fetching people also viewed products:', error);
    res.status(500).json({ error: 'Failed to fetch people also viewed products' });
  }
};


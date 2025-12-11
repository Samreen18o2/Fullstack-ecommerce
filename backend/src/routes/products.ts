import express from 'express';
import {
  getAllProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  importProducts,
  bulkDeleteProducts,
  restoreProduct,
  bulkRestoreProducts,
  getDeletedProducts,
  permanentDeleteProduct,
  bulkPermanentDeleteProducts
} from '../controllers/productController';

const router = express.Router();

// GET /api/products - List all products with pagination and filters
router.get('/', getAllProducts);

// GET /api/products/deleted - List deleted products
router.get('/deleted', getDeletedProducts);

// POST /api/products - Create a new product
router.post('/', createProduct);

// POST /api/products/import - Import products from CSV/Excel
router.post('/import', importProducts);

// DELETE /api/products/bulk - Bulk delete products
router.delete('/bulk', bulkDeleteProducts);

// DELETE /api/products/bulk/permanent - Bulk permanently delete products
router.delete('/bulk/permanent', bulkPermanentDeleteProducts);

// POST /api/products/bulk/restore - Bulk restore products
router.post('/bulk/restore', bulkRestoreProducts);

// POST /api/products/:id/restore - Restore a product
router.post('/:id/restore', restoreProduct);

// DELETE /api/products/:id/permanent - Permanently delete a product
router.delete('/:id/permanent', permanentDeleteProduct);

// GET /api/products/:id - Get a specific product
router.get('/:id', getProductById);

// PUT /api/products/:id - Update a product
router.put('/:id', updateProduct);

// DELETE /api/products/:id - Delete a product
router.delete('/:id', deleteProduct);

export default router;

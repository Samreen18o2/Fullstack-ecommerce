"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const productController_1 = require("../controllers/productController");
const router = express_1.default.Router();
// GET /api/products - List all products with pagination and filters
router.get('/', productController_1.getAllProducts);
// POST /api/products - Create a new product
router.post('/', productController_1.createProduct);
// GET /api/products/:id - Get a specific product
router.get('/:id', productController_1.getProductById);
// PUT /api/products/:id - Update a product
router.put('/:id', productController_1.updateProduct);
// DELETE /api/products/:id - Delete a product
router.delete('/:id', productController_1.deleteProduct);
exports.default = router;
//# sourceMappingURL=products.js.map
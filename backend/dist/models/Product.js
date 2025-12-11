"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.Category = void 0;
const mongoose_1 = __importStar(require("mongoose"));
var Category;
(function (Category) {
    Category["SHIRT"] = "SHIRT";
    Category["PANTS"] = "PANTS";
    Category["BAGS"] = "BAGS";
    Category["PERFUMES"] = "PERFUMES";
})(Category || (exports.Category = Category = {}));
const productImageSchema = new mongoose_1.Schema({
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
const productSchema = new mongoose_1.Schema({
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
    images: [productImageSchema]
}, {
    timestamps: true
});
exports.default = mongoose_1.default.model('Product', productSchema);
//# sourceMappingURL=Product.js.map
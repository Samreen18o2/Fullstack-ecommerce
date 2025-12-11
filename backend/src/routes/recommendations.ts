import express from 'express';
import {
  getRelatedProducts,
  getFrequentlyBoughtTogether,
  getRecommendedForYou,
  getPeopleAlsoViewed
} from '../controllers/recommendationController';

const router = express.Router();

// GET /api/recommendations/related/:productId - Get related products
router.get('/related', getRelatedProducts);

// GET /api/recommendations/frequently-bought-together - Get frequently bought together products
router.get('/frequently-bought-together', getFrequentlyBoughtTogether);

// GET /api/recommendations/recommended-for-you - Get personalized recommendations
router.get('/recommended-for-you', getRecommendedForYou);

// GET /api/recommendations/people-also-viewed - Get people also viewed products
router.get('/people-also-viewed', getPeopleAlsoViewed);

export default router;


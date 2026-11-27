import express from 'express';
import { getProducts, getProductById, createProduct } from '../controllers/productController.js';
import { verifyToken, authorizeRoles } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/', verifyToken, getProducts);
router.get('/:id', verifyToken, getProductById);
router.post('/', verifyToken, authorizeRoles('company_staff', 'admin'), createProduct);

export default router;

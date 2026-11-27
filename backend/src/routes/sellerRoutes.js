import express from 'express';
import { getSellers, getSellerById } from '../controllers/sellerController.js';
import { verifyToken } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/', verifyToken, getSellers);
router.get('/:id', verifyToken, getSellerById);

export default router;

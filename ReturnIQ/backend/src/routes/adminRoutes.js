import express from 'express';
import { resetDemoData } from '../controllers/adminController.js';
import { verifyToken, authorizeRoles } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Admin Reset Demo Data
router.post(
  '/reset-demo-data',
  verifyToken,
  authorizeRoles('admin'),
  resetDemoData
);

export default router;

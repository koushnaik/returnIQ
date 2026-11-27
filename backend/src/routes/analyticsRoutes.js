import express from 'express';
import {
  getCustomerAnalytics,
  getCompanyIntelligence,
  getAdminPlatformAnalytics,
  exportAnalyticsPDF,
} from '../controllers/analyticsController.js';
import { verifyToken, authorizeRoles } from '../middlewares/authMiddleware.js';

const router = express.Router();

// 1. Customer Personal Analytics
router.get(
  '/customer',
  verifyToken,
  authorizeRoles('customer', 'admin'),
  getCustomerAnalytics
);

// 2. Company Intelligence Analytics
router.get(
  '/company',
  verifyToken,
  authorizeRoles('company_staff', 'admin'),
  getCompanyIntelligence
);

// 3. Platform Admin Global Analytics
router.get(
  '/platform',
  verifyToken,
  authorizeRoles('admin'),
  getAdminPlatformAnalytics
);

// 4. Downloadable PDF Report
router.get(
  '/export-pdf',
  verifyToken,
  authorizeRoles('customer', 'company_staff', 'admin'),
  exportAnalyticsPDF
);

export default router;

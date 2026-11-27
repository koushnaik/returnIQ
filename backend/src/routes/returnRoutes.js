import express from 'express';
import {
  getReturnEligibleRegistrations,
  requestReturn,
  getMyReturns,
  getReturnDetails,
  getAllReturns,
  updateReturnStatus,
  addReturnMessage,
} from '../controllers/returnController.js';
import { verifyToken, authorizeRoles } from '../middlewares/authMiddleware.js';
import { uploadReturnPhoto } from '../middlewares/uploadMiddleware.js';

const router = express.Router();

// Customer: list products eligible for return
router.get(
  '/eligible-registrations',
  verifyToken,
  authorizeRoles('customer', 'admin'),
  getReturnEligibleRegistrations
);

// Customer: submit a return request
router.post(
  '/',
  verifyToken,
  authorizeRoles('customer', 'admin'),
  uploadReturnPhoto.single('photo'),
  requestReturn
);

// Customer: get own returns
router.get(
  '/my',
  verifyToken,
  authorizeRoles('customer', 'admin'),
  getMyReturns
);

// Staff & Admin: view returns queue
router.get(
  '/',
  verifyToken,
  authorizeRoles('company_staff', 'admin'),
  getAllReturns
);

// Get specific return request details
router.get(
  '/:id',
  verifyToken,
  getReturnDetails
);

// Update return status (Staff, Admin, Customer for shipment)
router.patch(
  '/:id/status',
  verifyToken,
  updateReturnStatus
);

// Send message in return thread
router.post(
  '/:id/messages',
  verifyToken,
  addReturnMessage
);

export default router;

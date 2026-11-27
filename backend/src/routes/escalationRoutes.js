import express from 'express';
import {
  createEscalation,
  getMyEscalations,
  getEscalations,
  getEscalationDetails,
  arbitrateEscalation,
} from '../controllers/escalationController.js';
import { verifyToken, authorizeRoles } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Customer: escalate a dispute
router.post(
  '/',
  verifyToken,
  authorizeRoles('customer', 'admin'),
  createEscalation
);

// Customer: view own escalations
router.get(
  '/my',
  verifyToken,
  authorizeRoles('customer', 'admin'),
  getMyEscalations
);

// Admin: view all platform escalations
router.get(
  '/',
  verifyToken,
  authorizeRoles('admin'),
  getEscalations
);

// Get specific escalation details (Customer or Admin)
router.get(
  '/:id',
  verifyToken,
  authorizeRoles('customer', 'admin'),
  getEscalationDetails
);

// Admin: render binding ruling
router.patch(
  '/:id/arbitrate',
  verifyToken,
  authorizeRoles('admin'),
  arbitrateEscalation
);

export default router;

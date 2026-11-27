import express from 'express';
import {
  getEligibleRegistrations,
  submitClaim,
  getMyClaims,
  getClaimById,
  getCompanyClaims,
  updateClaimStatus,
  updateLogisticsStatus,
  postClaimMessage,
} from '../controllers/claimController.js';
import { verifyToken, authorizeRoles } from '../middlewares/authMiddleware.js';
import { uploadEvidence } from '../middlewares/uploadMiddleware.js';

const router = express.Router();

// Customer: Check eligible items & submit
router.get('/eligible-registrations', verifyToken, authorizeRoles('customer', 'admin'), getEligibleRegistrations);
router.post('/', verifyToken, authorizeRoles('customer', 'admin'), uploadEvidence.array('evidence', 5), submitClaim);
router.get('/my', verifyToken, authorizeRoles('customer', 'admin'), getMyClaims);

// Staff / Admin claims overview
router.get('/', verifyToken, authorizeRoles('company_staff', 'admin'), getCompanyClaims);

// Specific claim details & management
router.get('/:id', verifyToken, getClaimById);
router.patch('/:id/status', verifyToken, authorizeRoles('company_staff', 'admin'), updateClaimStatus);
router.patch('/:id/logistics', verifyToken, authorizeRoles('company_staff', 'admin'), updateLogisticsStatus);

// Threaded communications & customer info replies
router.post('/:id/messages', verifyToken, postClaimMessage);

export default router;

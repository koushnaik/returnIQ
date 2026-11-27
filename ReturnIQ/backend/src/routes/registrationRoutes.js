import express from 'express';
import {
  registerProduct,
  getMyRegistrations,
  getRegistrationById,
  getAllRegistrations,
  verifyRegistration,
} from '../controllers/registrationController.js';
import { verifyToken, authorizeRoles } from '../middlewares/authMiddleware.js';
import { uploadInvoice } from '../middlewares/uploadMiddleware.js';

const router = express.Router();

// Customer registration routes
router.post('/', verifyToken, authorizeRoles('customer', 'admin'), uploadInvoice.single('invoice'), registerProduct);
router.get('/my', verifyToken, authorizeRoles('customer', 'admin'), getMyRegistrations);

// Staff / Admin overview
router.get('/all', verifyToken, authorizeRoles('company_staff', 'admin'), getAllRegistrations);

// Single registration & verification actions
router.get('/:id', verifyToken, getRegistrationById);
router.patch('/:id/verify', verifyToken, authorizeRoles('company_staff', 'admin'), verifyRegistration);

export default router;

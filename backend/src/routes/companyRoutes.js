import express from 'express';
import { getCompanies, getCompanyById, createCompany } from '../controllers/companyController.js';
import { verifyToken, authorizeRoles } from '../middlewares/authMiddleware.js';

const router = express.Router();

router.get('/', verifyToken, getCompanies);
router.get('/:id', verifyToken, getCompanyById);
router.post('/', verifyToken, authorizeRoles('admin'), createCompany);

export default router;

import express from 'express';
import { register, login, getMe, updateProfile } from '../controllers/authController.js';
import { verifyToken, authorizeRoles } from '../middlewares/authMiddleware.js';

const router = express.Router();

// Public auth routes
router.post('/register', register);
router.post('/login', login);

// Authenticated profile routes
router.get('/me', verifyToken, getMe);
router.put('/profile', verifyToken, updateProfile);

// Role-protected dashboard verification endpoints
router.get('/customer-dashboard', verifyToken, authorizeRoles('customer', 'admin'), (req, res) => {
  res.json({
    success: true,
    message: 'Authorized: Welcome to Customer Dashboard',
    role: req.user.role,
    user: req.user,
  });
});

router.get('/staff-dashboard', verifyToken, authorizeRoles('company_staff', 'admin'), (req, res) => {
  res.json({
    success: true,
    message: 'Authorized: Welcome to Company Staff Portal',
    role: req.user.role,
    user: req.user,
  });
});

router.get('/admin-dashboard', verifyToken, authorizeRoles('admin'), (req, res) => {
  res.json({
    success: true,
    message: 'Authorized: Welcome to ReturnIQ Admin Control Panel',
    role: req.user.role,
    user: req.user,
  });
});

export default router;

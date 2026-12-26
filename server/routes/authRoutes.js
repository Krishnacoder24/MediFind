import express from 'express'
import { registerPatient, loginPatient } from '../controllers/patientAuthController.js'    // import patient auth functions
import { registerPharmacy, loginPharmacy } from '../controllers/pharmacyAuthController.js';   // Import pharmacy auth functions
import { getMe,loginAdmin } from '../controllers/authController.js';    // Import shared auth functions (works for all roles)
import { protect, restrictToPatient, restrictToPharmacy } from '../middleware/authMiddleware.js';  // Import protect middleware (JWT Authentication)


// Create a mini express app just for auth routes
const router = express.Router();

// When someone sends an POST request to /register, run registerPatient
router.post('/patient/register', registerPatient);
router.post('/patient/login', loginPatient);

// Pharmacy Routes
router.post('/pharmacy/register', registerPharmacy);
router.post('/pharmacy/login', loginPharmacy);

// Shared Auth Routes
// protect run first -> validates JWT -> then getMe fetches the profile
router.get('/me', protect, getMe);
router.post('/admin/login', loginAdmin);   // For the admin

export default router;
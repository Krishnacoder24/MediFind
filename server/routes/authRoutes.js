import express from 'express'
import { registerPatient, loginPatient } from '../controllers/authController.js'


// Create a mini express app just for auth routes
const router = express.Router();

// When someone sends an POST request to /register, run registerPatient
router.post('/patient/register', registerPatient);
router.post('/patient/login', loginPatient);

export default router;
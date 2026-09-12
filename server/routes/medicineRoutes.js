import express from 'express'
import { searchMedicines } from '../controllers/medicineController.js'

// Create a mini express app just for medicine routes
const router = express.Router();

// Medicines Routes
// GET /api/medicines/search?q=paracetamol
router.get('/search', searchMedicines)

export default router;
import express from 'express'
import { searchMedicines, getMedicineInfo } from '../controllers/medicineController.js'

// Create a mini express app just for medicine routes
const router = express.Router();

// Medicines Routes
// GET /api/medicines/search?q=paracetamol
router.get('/search', searchMedicines)
// GET /api/medicines/:id/info
router.get('/:id/info', getMedicineInfo)

export default router;
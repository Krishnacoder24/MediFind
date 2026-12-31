import express from 'express'
import { searchMedicines, getMedicineInfo,checkDrugInteractions, getMedicineAvailability, identifyMedicine,explainMedicineSimply } from '../controllers/medicineController.js';
import upload from '../middleware/uploadMiddleware.js';
import { searchLogger } from '../middleware/searchLogger.js';
import { streamMedicineAvailability } from '../services/realtimeService.js';



// Create a mini express app just for medicine routes
const router = express.Router();

// Medicines Routes

// GET /api/medicines/:id/info
router.get('/:id/info', getMedicineInfo)

// GET /api/medicines/:id/explain
router.get('/:id/explain', explainMedicineSimply);

// GET /api/medicines/interactins?drugs=paracetoml,ibuprofen
router.get('/interactions',checkDrugInteractions);


// POST /api/medicines/identify
router.post('/identify', upload.single('image'), identifyMedicine);

// GET /api/medicines/search?q=paracetamol
router.get('/search', searchLogger, searchMedicines);

// GET /api/medicines/:id/availability?lat=23.02&lng=72.57&radius=5
router.get('/:id/availability', searchLogger, getMedicineAvailability)// SSE for real-time updates;


router.get('/:id/stream', streamMedicineAvailability);

export default router;
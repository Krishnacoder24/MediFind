import express from "express";
import {protect,restrictToPharmacy} from "../middleware/authMiddleware.js";
import {
  getPharmacyInventory,
  addMedicineToInventory,
  updateInventoryItem,
  deleteInventoryItem,
  bulkUploadInventory,
  getShortageHeatmap,
  getReorderAdvisor,
  getPharmacyAnalytics,
  getPharmacyAlertsSummary
} from "../controllers/inventoryController.js"
import { uploadCSV } from "../middleware/uploadMiddleware.js";


const router = express.Router();


// Protect all routes in this file: must be logged in AND role==="pharmacist"

router.use(protect,restrictToPharmacy);

router.get("/inventory", getPharmacyInventory);
router.post("/inventory", addMedicineToInventory);
router.put("/inventory/:medicineId", updateInventoryItem);
router.delete("/inventory/:medicineId", deleteInventoryItem);

// POST /api/pharmacy/inventory/bulk
router.post("/inventory/bulk",uploadCSV.single("file"),bulkUploadInventory);

// GET /api/pharmacy/heatmap?pharmacy_id=xxx
router.get("/heatmap",getShortageHeatmap);

// GET /api/pharmacy/advisor
router.get("/advisor", getReorderAdvisor);

// GET /api/pharmacy/analytics
router.get("/analytics", getPharmacyAnalytics);

// GET /api/pharmacy/alerts-summary
router.get("/alerts-summary", getPharmacyAlertsSummary);


export default router;
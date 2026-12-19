import express from "express";
import {protect,restrictToPharmacy} from "../middleware/authMiddleware.js";
import {
  getPharmacyInventory,
  addMedicineToInventory,
  updateInventoryItem,
  deleteInventoryItem,bulkUploadInventory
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


export default router;
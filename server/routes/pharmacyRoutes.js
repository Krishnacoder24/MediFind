import express from "express";
import {protect,restrictToPharmacy} from "../middleware/authMiddleware.js";
import {
  getPharmacyInventory,
  addMedicineToInventory,
  updateInventoryItem,
  deleteInventoryItem
} from "../controllers/inventoryController.js"


const router = express.Router();


// Protect all routes in this file: must be logged in AND role==="pharmacist"

router.use(protect,restrictToPharmacy);

router.get("/inventory", getPharmacyInventory);
router.post("/inventory", addMedicineToInventory);
router.put("/inventory/:medicineId", updateInventoryItem);
router.delete("/inventory/:medicineId", deleteInventoryItem);


export default router;
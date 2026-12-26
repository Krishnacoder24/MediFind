import express from "express";
import { protect, restrictToAdmin } from "../middleware/authMiddleware.js";
import {
    getPendingPharmacies,
    verifyPharmacy,
    getPendingMedicines,
    approvePendingMedicine,
    getPendingInteractions,
    verifyInteraction
} from "../controllers/adminController.js";

const router = express.Router();

router.use(protect, restrictToAdmin);

router.get("/pharmacies/pending", getPendingPharmacies);
router.put("/pharmacies/:id/verify", verifyPharmacy);

router.get("/medicines/pending", getPendingMedicines);
router.put("/medicines/:id/approve", approvePendingMedicine);

router.get("/interactions/pending", getPendingInteractions);
router.put("/interactions/:id/verify", verifyInteraction);

export default router;
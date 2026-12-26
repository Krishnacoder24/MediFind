import express from "express";
import { protect, restrictToAdmin } from "../middleware/authMiddleware.js";
import { getPendingPharmacies, verifyPharmacy } from "../controllers/adminController.js";

const router = express.Router();

router.use(protect, restrictToAdmin);

router.get("/pharmacies/pending", getPendingPharmacies);
router.put("/pharmacies/:id/verify", verifyPharmacy);

export default router;
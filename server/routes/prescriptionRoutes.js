import express from "express";
import upload from "../middleware/uploadMiddleware.js";
import { scanPrescription, planPrescriptionPickup } from "../controllers/prescriptionController.js";


const router = express.Router();

// POST /api/prescriptions/scan
router.post("/scan",upload.single("image"),scanPrescription);

// POST /api/prescriptions/plan
router.post("/plan", upload.single("image"), planPrescriptionPickup);


export default router;
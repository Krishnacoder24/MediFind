import express from "express";
import upload from "../middleware/uploadMiddleware.js";
import { scanPrescription } from "../controllers/prescriptionController.js";


const router = express.Router();

// POST /api/prescription/scan
router.post("/scan",upload.single("image"),scanPrescription);


export default router;
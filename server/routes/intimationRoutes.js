import express from "express";
import { protect, restrictToPatient, restrictToPharmacy } from "../middleware/authMiddleware.js";
import {
    createIntimation,
    getPatientIntimations,
    getPharmacyIntimations,
    updateIntimationStatus
} from "../controllers/intimationController.js";

const router = express.Router();

router.post("/", protect, restrictToPatient, createIntimation);
router.get("/patient", protect, restrictToPatient, getPatientIntimations);
router.get("/pharmacy", protect, restrictToPharmacy, getPharmacyIntimations);
router.put("/:id/status", protect, restrictToPharmacy, updateIntimationStatus);

export default router;
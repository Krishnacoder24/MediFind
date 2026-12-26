import express from "express";
import {
    getAllDiseases,
    getDiseaseMedicines,
    symptomChecker
} from "../controllers/diseaseController.js";

const router = express.Router();

router.get("/", getAllDiseases);
router.post("/symptom-check", symptomChecker);
router.get("/:id/medicines", getDiseaseMedicines);

export default router;
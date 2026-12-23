import express from "express";
import { protect,restrictToPatient } from "../middleware/authMiddleware.js";
import { getPatientMedicines,addPatientMedicine,updatePatientMedicine,deletePatientMedicine } from "../controllers/patientMedicineController.js";
import { getMedicalHistory,addMedicalHistory,deleteMedicalHistory,getRecommendedMedicines } from "../controllers/patientHistoryController.js";


const router = express.Router();

// Protect all routes in this file; must be logged in AND role === "patient"

router.use(protect,restrictToPatient);

router.get("/medicines",getPatientMedicines);
router.post("/medicines",addPatientMedicine);
router.put("/medicines/:id",updatePatientMedicine);
router.delete("/medicines/:id",deletePatientMedicine);


// Medical History routes
router.get("/history",getMedicalHistory);
router.post("/history",addMedicalHistory);
router.get("/history/medicines",getRecommendedMedicines);
router.delete("/history/:id",deleteMedicalHistory);


export default router;
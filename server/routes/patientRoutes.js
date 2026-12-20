import express from "express";
import { protect,restrictToPatient } from "../middleware/authMiddleware.js";
import { getPatientMedicines,addPatientMedicine,updatePatientMedicine,deletePatientMedicine } from "../controllers/patientMedicineController.js";


const router = express.Router();

// Protect all routes in this file; must be logged in AND role === "patient"

router.use(protect,restrictToPatient);

router.get("/medicines",getPatientMedicines);
router.post("/medicines",addPatientMedicine);
router.put("/medicines/:id",updatePatientMedicine);
router.delete("/medicines/:id",deletePatientMedicine);


export default router;
import express from "express";
import { protect, restrictToAdmin } from "../middleware/authMiddleware.js";
import {
    getPendingPharmacies,
    verifyPharmacy,
    getPendingMedicines,
    approvePendingMedicine,
    getPendingInteractions,
    verifyInteraction,
    getAdminOverview,
    getAllUsers,
    deleteUserByAdmin,
    getAllPharmacies,
    deletePharmacyByAdmin,
    addMedicineByAdmin,
    deleteMedicineByAdmin
} from "../controllers/adminController.js";

const router = express.Router();

router.use(protect, restrictToAdmin);

router.get("/pharmacies/pending", getPendingPharmacies);
router.put("/pharmacies/:id/verify", verifyPharmacy);

router.get("/medicines/pending", getPendingMedicines);
router.put("/medicines/:id/approve", approvePendingMedicine);

router.get("/interactions/pending", getPendingInteractions);
router.put("/interactions/:id/verify", verifyInteraction);

router.get("/overview", getAdminOverview);
router.get("/users", getAllUsers);
router.delete("/users/:id", deleteUserByAdmin);

router.get("/pharmacies", getAllPharmacies);
router.delete("/pharmacies/:id", deletePharmacyByAdmin);

router.post("/medicines", addMedicineByAdmin);
router.delete("/medicines/:id", deleteMedicineByAdmin);

export default router;
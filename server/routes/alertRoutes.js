import express from "express";
import {protect,restrictToPatient} from "../middleware/authMiddleware.js";
import{
  getUserAlerts,
  markAlertAsRead,
  createRestockAlert
} from "../controllers/alertController.js";


const router = express.Router();

router.get("/",protect,getUserAlerts);
router.put("/:id/read",protect,markAlertAsRead);
router.post("/restock",protect,restrictToPatient,createRestockAlert);

export default router;

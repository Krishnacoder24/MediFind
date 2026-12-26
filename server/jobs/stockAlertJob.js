import cron from "node-cron";
import nodemailer from "nodemailer";
import PatientMedicine from "../models/patientMedicineModel.js";
import Inventory from "../models/inventoryModel.js";
import Alert from "../models/alertModel.js";
import User from "../models/userModel.js";
import PharmacyUser from "../models/pharmacyUserModel.js";
import "../models/patientModel.js";
import "../models/pharmacyModel.js";
import "../models/medicineModel.js";
import "../models/diseaseModel.js";
import PatientMedicalHistory from "../models/patientMedicalHistoryModel.js";
import { expireOldIntimations } from "../controllers/intimationController.js";

// Create Nodemailer transporter only if EMAIL_USER & EMAIL_PASS are set in .env
const getMailTransporter = () => {
    if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
        return null;
    }

    return nodemailer.createTransport({
        service: "gmail",
        auth: {
            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS
        }
    });
};

// Send low-stock email to patient (skips gracefully if email isn't configured)
const sendLowStockEmail = async (toEmail, patientName, medicineName, remainingQty, pharmacies) => {
    const transporter = getMailTransporter();
    if (!transporter || !toEmail) {
        console.log(`📧 [Email skipped - no SMTP config] Low stock for ${toEmail}: ${medicineName}`);
        return;
    }

    const pharmacyList =
        pharmacies.length > 0
            ? pharmacies.map((p) => `- ${p.pharmacy_id.name} (${p.pharmacy_id.address}, ${p.pharmacy_id.city})`).join("\n")
            : "No nearby pharmacies currently in stock.";

    await transporter.sendMail({
        from: process.env.EMAIL_USER,
        to: toEmail,
        subject: `MediFind Alert: Low stock for ${medicineName}`,
        text: `Hi ${patientName || "there"},\n\nYour stock for ${medicineName} is low (${remainingQty} remaining).\n\nAvailable nearby pharmacies:\n${pharmacyList}\n\n— MediFind`
    });
};

// Job 1: Check PatientMedicine where quantity_remaining <= low_quantity_threshold
export const checkPatientLowStock = async () => {
    try {
        await expireOldIntimations();

        const lowItems = await PatientMedicine.find({
            is_active: true,
            $expr: { $lte: ["$quantity_remaining", "$low_quantity_threshold"] }
        })
            .populate("patient_id")
            .populate("medicine_id", "name strength");

        let alertsCreated = 0;

        for (const item of lowItems) {
            if (!item.patient_id || !item.medicine_id) continue;

            const user = await User.findById(item.patient_id.user_id).select("name email");
            if (!user) continue;

            // Avoid creating duplicate unread alerts every 15 minutes
            const existingAlert = await Alert.findOne({
                receiver_id: user._id,
                medicine_id: item.medicine_id._id,
                alert_type: "low_stock_patient",
                is_read: false
            });
            if (existingAlert) continue;

            // Check patient's current medical conditions for chronic-care context
            const activeHistory = await PatientMedicalHistory.find({
                patient_id: item.patient_id._id,
                is_current: true
            }).populate("disease_id", "name");
            const conditionNames = activeHistory
                .map((h) => h.disease_id?.name)
                .filter(Boolean);

            // Find up to 3 pharmacies stocking this medicine
            const availableAt = await Inventory.find({
                medicine_id: item.medicine_id._id,
                is_available: true,
                quantity_in_stock: { $gt: 0 }
            })
                .populate("pharmacy_id", "name address city")
                .limit(3);

            const validPharmacies = availableAt.filter((inv) => inv.pharmacy_id);
            const topPharmacy = validPharmacies[0]?.pharmacy_id;
            const conditionTag = conditionNames.length > 0 ? ` (linked to ${conditionNames.join(", ")})` : "";
            const refillDraft = topPharmacy
                ? ` Suggested refill: Reserve at ${topPharmacy.name}? (Confirm via POST /api/intimations)`
                : "";

            await Alert.create({
                receiver_id: user._id,
                medicine_id: item.medicine_id._id,
                pharmacy_id: topPharmacy?._id || null,
                alert_type: "low_stock_patient",
                message: `Low stock for ${item.medicine_id.name} (${item.quantity_remaining} left)${conditionTag}.${refillDraft}`
            });

            await sendLowStockEmail(
                user.email,
                user.name,
                item.medicine_id.name,
                item.quantity_remaining,
                validPharmacies
            );

            alertsCreated++;
        }

        console.log(`⏰ [Patient Low-Stock Job] Checked ${lowItems.length} items, created ${alertsCreated} alerts.`);
    } catch (error) {
        console.error("checkPatientLowStock error:", error.message);
    }
};

// Job 2: Check Inventory where quantity_in_stock <= low_stock_threshold
export const checkPharmacyLowStock = async () => {
    try {
        const lowInventory = await Inventory.find({
            $expr: { $lte: ["$quantity_in_stock", "$low_stock_threshold"] }
        })
            .populate("pharmacy_id", "name")
            .populate("medicine_id", "name");

        let alertsCreated = 0;

        for (const inv of lowInventory) {
            if (!inv.pharmacy_id || !inv.medicine_id) continue;

            const pharmacyUser = await PharmacyUser.findOne({
                pharmacy_id: inv.pharmacy_id._id,
                is_verified: true
            });
            if (!pharmacyUser) continue;

            const existingAlert = await Alert.findOne({
                receiver_id: pharmacyUser.user_id,
                medicine_id: inv.medicine_id._id,
                pharmacy_id: inv.pharmacy_id._id,
                alert_type: "low_stock_pharmacist",
                is_read: false
            });
            if (existingAlert) continue;

            await Alert.create({
                receiver_id: pharmacyUser.user_id,
                medicine_id: inv.medicine_id._id,
                pharmacy_id: inv.pharmacy_id._id,
                alert_type: "low_stock_pharmacist",
                message: `Low stock warning at ${inv.pharmacy_id.name}: ${inv.medicine_id.name} has ${inv.quantity_in_stock} units left.`
            });

            alertsCreated++;
        }

        console.log(`⏰ [Pharmacy Low-Stock Job] Checked ${lowInventory.length} items, created ${alertsCreated} alerts.`);
    } catch (error) {
        console.error("checkPharmacyLowStock error:", error.message);
    }
};

// Start both cron schedules
export const startStockAlertJobs = () => {
    // Every 15 minutes
    cron.schedule("*/15 * * * *", checkPatientLowStock);

    // Every hour (minute 0)
    cron.schedule("0 * * * *", checkPharmacyLowStock);

    console.log("🕒 Stock alert cron jobs scheduled (patient: 15m, pharmacy: 1h)");
};
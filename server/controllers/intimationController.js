import mongoose from "mongoose";
import AdvanceIntimation from "../models/advanceIntimationModel.js";
import Patient from "../models/patientModel.js";
import Pharmacy from "../models/pharmacyModel.js";
import PharmacyUser from "../models/pharmacyUserModel.js";
import Medicine from "../models/medicineModel.js";
import Inventory from "../models/inventoryModel.js";
import Alert from "../models/alertModel.js";

const MAX_HOLD_MINUTES = 90;

// Helper: auto-cancel any pending/confirmed holds past expires_at
export const expireOldIntimations = async () => {
    const result = await AdvanceIntimation.updateMany(
        {
            status: { $in: ["pending", "confirmed"] },
            expires_at: { $lt: new Date() }
        },
        { $set: { status: "cancelled" } }
    );
    return result.modifiedCount;
};

// @desc Patient reserves/holds medicine at a pharmacy (max 90 mins, optional caregiver pickup)
// @route POST /api/intimations
// @access Protected (Patient only)
export const createIntimation = async (req, res) => {
    try {
        const patient = await Patient.findOne({ user_id: req.user.user_id });
        if (!patient) {
            return res.status(404).json({ message: "Patient profile not found" });
        }

        const {
            pharmacy_id,
            medicine_id,
            quantity_requested,
            hold_minutes,
            urgency,
            pickup_by_name,
            pickup_by_phone,
            notes
        } = req.body;

        if (!mongoose.Types.ObjectId.isValid(pharmacy_id) || !mongoose.Types.ObjectId.isValid(medicine_id)) {
            return res.status(400).json({ message: "Valid pharmacy_id and medicine_id are required" });
        }

        const qty = Number(quantity_requested);
        if (!Number.isFinite(qty) || qty < 1) {
            return res.status(400).json({ message: "quantity_requested must be at least 1" });
        }

        // Flexible hold time: default 60 min, capped at 90 min
        const requestedMinutes = hold_minutes !== undefined ? Number(hold_minutes) : 60;
        if (!Number.isFinite(requestedMinutes) || requestedMinutes < 10 || requestedMinutes > MAX_HOLD_MINUTES) {
            return res.status(400).json({
                message: `hold_minutes must be between 10 and ${MAX_HOLD_MINUTES} minutes`
            });
        }

        const [pharmacy, medicine, inventory] = await Promise.all([
            Pharmacy.findById(pharmacy_id).select("name address city phone_number is_active"),
            Medicine.findById(medicine_id).select("name strength"),
            Inventory.findOne({ pharmacy_id, medicine_id })
        ]);

        if (!pharmacy || !pharmacy.is_active) {
            return res.status(404).json({ message: "Pharmacy not found or inactive" });
        }
        if (!medicine) {
            return res.status(404).json({ message: "Medicine not found" });
        }
        if (!inventory || !inventory.is_available || inventory.quantity_in_stock < qty) {
            return res.status(400).json({
                message: "Requested quantity is not available at this pharmacy"
            });
        }

        const pickupCode = Math.floor(1000 + Math.random() * 9000).toString();
        const expiresAt = new Date(Date.now() + requestedMinutes * 60 * 1000);

        const intimation = await AdvanceIntimation.create({
            patient_id: patient._id,
            pharmacy_id,
            medicine_id,
            quantity_requested: qty,
            urgency: urgency === "urgent" ? "urgent" : "normal",
            pickup_code: pickupCode,
            expires_at: expiresAt,
            expected_arrival: expiresAt,
            pickup_by_name: pickup_by_name ?? null,
            pickup_by_phone: pickup_by_phone ?? null,
            notes: notes ?? null
        });

        // Notify verified pharmacist immediately via Alert
        const pharmacyUser = await PharmacyUser.findOne({ pharmacy_id, is_verified: true });
        if (pharmacyUser) {
            const tag = intimation.urgency === "urgent" ? "[URGENT] " : "";
            const pickupWho = pickup_by_name ? ` (Pickup by: ${pickup_by_name})` : "";
            await Alert.create({
                receiver_id: pharmacyUser.user_id,
                medicine_id,
                pharmacy_id,
                alert_type: "advance_intimation",
                message: `${tag}Hold request for ${qty}x ${medicine.name} — Code: ${pickupCode}${pickupWho}`
            });
        }

        res.status(201).json({
            message: `Medicine reserved for ${requestedMinutes} minutes`,
            pickup_code: pickupCode,
            expires_at: expiresAt,
            pharmacy_phone: pharmacy.phone_number,
            pharmacy_name: pharmacy.name,
            pharmacy_address: pharmacy.address,
            intimation
        });
    } catch (error) {
        console.error("createIntimation error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};

// @desc Get logged-in patient's reservations
// @route GET /api/intimations/patient
// @access Protected (Patient only)
export const getPatientIntimations = async (req, res) => {
    try {
        await expireOldIntimations();

        const patient = await Patient.findOne({ user_id: req.user.user_id });
        if (!patient) {
            return res.status(404).json({ message: "Patient profile not found" });
        }

        const intimations = await AdvanceIntimation.find({ patient_id: patient._id })
            .populate("pharmacy_id", "name address city phone_number")
            .populate("medicine_id", "name generic_name strength")
            .sort({ createdAt: -1 });

        res.status(200).json({ count: intimations.length, intimations });
    } catch (error) {
        console.error("getPatientIntimations error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};

// @desc Get incoming reservations for the logged-in pharmacy
// @route GET /api/intimations/pharmacy
// @access Protected (Pharmacist only)
export const getPharmacyIntimations = async (req, res) => {
    try {
        await expireOldIntimations();

        const intimations = await AdvanceIntimation.find({ pharmacy_id: req.user.pharmacy_id })
            .populate("medicine_id", "name generic_name strength")
            .populate("patient_id", "city emergency_contact")
            .sort({ createdAt: -1 });

        res.status(200).json({ count: intimations.length, intimations });
    } catch (error) {
        console.error("getPharmacyIntimations error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};

// @desc Pharmacy updates reservation status (confirmed, ready, collected, cancelled)
// @route PUT /api/intimations/:id/status
// @access Protected (Pharmacist only)
export const updateIntimationStatus = async (req, res) => {
    try {
        const { id } = req.params;
        const { status, pickup_code } = req.body;

        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid intimation ID" });
        }

        if (!["confirmed", "ready", "collected", "cancelled"].includes(status)) {
            return res.status(400).json({
                message: "status must be 'confirmed', 'ready', 'collected', or 'cancelled'"
            });
        }

        const intimation = await AdvanceIntimation.findOne({
            _id: id,
            pharmacy_id: req.user.pharmacy_id
        });
        if (!intimation) {
            return res.status(404).json({ message: "Reservation not found" });
        }

        // Verify 4-digit pickup_code when marking collected
        if (status === "collected" && pickup_code !== intimation.pickup_code) {
            return res.status(400).json({ message: "Invalid 4-digit pickup_code" });
        }

        intimation.status = status;
        await intimation.save();

        res.status(200).json({
            message: `Reservation marked as ${status}`,
            intimation
        });
    } catch (error) {
        console.error("updateIntimationStatus error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};
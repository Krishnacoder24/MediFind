import mongoose from "mongoose";
import PharmacyUser from "../models/pharmacyUserModel.js";
import Pharmacy from "../models/pharmacyModel.js";
import PendingMedicine from "../models/pendingMedicineModel.js";
import Medicine from "../models/medicineModel.js";
import DrugInteraction from "../models/drugInteractionModel.js";

// Helper: pre-screen a pending pharmacy for license format, valid GPS, and duplicates
const preScreenPharmacy = async (pharmacy) => {
    const checksPassed = [];
    const flags = [];

    if (!pharmacy) {
        return { risk_level: "high", checks_passed: [], flags: ["Missing linked Pharmacy record"] };
    }

    if (pharmacy.license_no && /^[A-Z0-9-]{6,}$/i.test(pharmacy.license_no.trim())) {
        checksPassed.push("Valid license format");
    } else {
        flags.push("Suspicious or short license number format");
    }

    const validCoords =
        Number.isFinite(pharmacy.latitude) &&
        Number.isFinite(pharmacy.longitude) &&
        pharmacy.latitude >= -90 &&
        pharmacy.latitude <= 90 &&
        pharmacy.longitude >= -180 &&
        pharmacy.longitude <= 180 &&
        !(pharmacy.latitude === 0 && pharmacy.longitude === 0);

    if (validCoords) {
        checksPassed.push("Valid GPS coordinates");
    } else {
        flags.push("Invalid or (0,0) GPS coordinates");
    }

    const duplicate = await Pharmacy.findOne({
        _id: { $ne: pharmacy._id },
        $or: [
            { address: new RegExp(`^${pharmacy.address?.trim()}$`, "i") },
            ...(pharmacy.phone_number?.length ? [{ phone_number: { $in: pharmacy.phone_number } }] : [])
        ]
    });

    if (!duplicate) {
        checksPassed.push("No duplicate phone/address");
    } else {
        flags.push(`Possible duplicate of ${duplicate.name}`);
    }

    const riskLevel = flags.length === 0 ? "low" : flags.length === 1 ? "medium" : "high";
    return { risk_level: riskLevel, checks_passed: checksPassed, flags };
};

// @desc Get all pharmacies waiting for admin approval (with automated pre-screen risk summary)
// @route GET /api/admin/pharmacies/pending
// @access Protected (Admin only)
export const getPendingPharmacies = async (req, res) => {
    try {
        const pending = await PharmacyUser.find({ is_verified: false })
            .populate("user_id", "name email")
            .populate("pharmacy_id", "name owner_name license_no address city pincode latitude longitude phone_number")
            .sort({ createdAt: -1 });

        const enriched = await Promise.all(
            pending.map(async (entry) => ({
                ...entry.toObject(),
                pre_screen: await preScreenPharmacy(entry.pharmacy_id)
            }))
        );

        res.status(200).json({
            count: enriched.length,
            pending_pharmacies: enriched
        });
    } catch (error) {
        console.error("getPendingPharmacies error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};


// @desc Approve (or revoke) a pharmacy user by PharmacyUser _id
// @route PUT /api/admin/pharmacies/:id/verify
// @access Protected (Admin only)
export const verifyPharmacy = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid PharmacyUser ID" });
        }

        const isVerified = req.body?.is_verified !== undefined ? Boolean(req.body.is_verified) : true;

        const updated = await PharmacyUser.findByIdAndUpdate(
            id,
            { is_verified: isVerified },
            { new: true }
        )
            .populate("user_id", "name email")
            .populate("pharmacy_id", "name license_no");

        if (!updated) {
            return res.status(404).json({ message: "PharmacyUser not found" });
        }

        res.status(200).json({
            message: isVerified ? "Pharmacy verified and approved" : "Pharmacy verification revoked",
            pharmacy_user: updated
        });
    } catch (error) {
        console.error("verifyPharmacy error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};

// @desc Get all AI-enriched pending medicines awaiting 1-click admin approval
// @route GET /api/admin/medicines/pending
// @access Protected (Admin only)
export const getPendingMedicines = async (req, res) => {
    try {
        const pending = await PendingMedicine.find({ status: "pending" }).sort({ createdAt: -1 });
        res.status(200).json({ count: pending.length, pending_medicines: pending });
    } catch (error) {
        console.error("getPendingMedicines error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};

// @desc 1-click approve or reject an AI-drafted PendingMedicine into the Medicine catalog
// @route PUT /api/admin/medicines/:id/approve
// @access Protected (Admin only)
export const approvePendingMedicine = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid PendingMedicine ID" });
        }

        const pending = await PendingMedicine.findById(id);
        if (!pending) {
            return res.status(404).json({ message: "PendingMedicine draft not found" });
        }

        const action = req.body?.action === "reject" ? "reject" : "approve";
        if (action === "reject") {
            pending.status = "rejected";
            await pending.save();
            return res.status(200).json({ message: "Pending medicine rejected", pending });
        }

        const createdMedicine = await Medicine.create({
            name: req.body?.name || pending.detected_name,
            generic_name: req.body?.generic_name || pending.suggested_generic_name,
            brand_name: req.body?.brand_name || pending.brand_name,
            manufacturer: req.body?.manufacturer || pending.manufacturer,
            category: req.body?.category || pending.category,
            dosage_form: req.body?.dosage_form || pending.dosage_form,
            strength: req.body?.strength || pending.strength,
            side_effects: pending.side_effects,
            contraindications: pending.contraindications,
            usage_instructions: pending.usage_instructions
        });

        pending.status = "approved";
        await pending.save();

        res.status(200).json({
            message: "Medicine approved and added to catalog",
            medicine: createdMedicine
        });
    } catch (error) {
        console.error("approvePendingMedicine error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};

// @desc Get all drug interactions flagged for admin review (minor or confidence < 80)
// @route GET /api/admin/interactions/pending
// @access Protected (Admin only)
export const getPendingInteractions = async (req, res) => {
    try {
        const pending = await DrugInteraction.find({ needs_review: true }).sort({ createdAt: -1 });
        res.status(200).json({ count: pending.length, pending_interactions: pending });
    } catch (error) {
        console.error("getPendingInteractions error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};

// @desc Verify or override an AI-classified DrugInteraction severity
// @route PUT /api/admin/interactions/:id/verify
// @access Protected (Admin only)
export const verifyInteraction = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid DrugInteraction ID" });
        }

        const updates = { verified_by: "admin", needs_review: false };
        if (req.body?.severity) {
            if (!["minor", "moderate", "major"].includes(req.body.severity)) {
                return res.status(400).json({ message: "severity must be 'minor', 'moderate', or 'major'" });
            }
            updates.severity = req.body.severity;
        }

        const updated = await DrugInteraction.findByIdAndUpdate(id, updates, { new: true });
        if (!updated) {
            return res.status(404).json({ message: "DrugInteraction record not found" });
        }

        res.status(200).json({
            message: "Drug interaction verified",
            interaction: updated
        });
    } catch (error) {
        console.error("verifyInteraction error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};
import mongoose from "mongoose";
import PharmacyUser from "../models/pharmacyUserModel.js";
import Pharmacy from "../models/pharmacyModel.js";
import PendingMedicine from "../models/pendingMedicineModel.js";
import Medicine from "../models/medicineModel.js";
import DrugInteraction from "../models/drugInteractionModel.js";
import User from "../models/userModel.js";
import Patient from "../models/patientModel.js";
import Inventory from "../models/inventoryModel.js";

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

// @desc Get admin overview counts
// @route GET /api/admin/overview
// @access Protected (Admin only)
export const getAdminOverview = async (req, res) => {
    try {
        const [patients, pharmacists, pharmacies, medicines, pendingPharmacies, pendingMedicines] =
            await Promise.all([
                User.countDocuments({ role: "patient" }),
                User.countDocuments({ role: "pharmacist" }),
                Pharmacy.countDocuments(),
                Medicine.countDocuments(),
                PharmacyUser.countDocuments({ is_verified: false }),
                PendingMedicine.countDocuments({ status: "pending" })
            ]);

        res.status(200).json({
            counts: {
                patients,
                pharmacists,
                pharmacies,
                medicines,
                pending_pharmacies: pendingPharmacies,
                pending_medicines: pendingMedicines
            }
        });
    } catch (error) {
        console.error("getAdminOverview error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};

// @desc List all users (patients, pharmacists, admins)
// @route GET /api/admin/users
// @access Protected (Admin only)
export const getAllUsers = async (req, res) => {
    try {
        const filter = req.query.role ? { role: req.query.role } : {};
        const users = await User.find(filter).select("-password_hash").sort({ createdAt: -1 });
        res.status(200).json({ count: users.length, users });
    } catch (error) {
        console.error("getAllUsers error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};

// @desc Delete any non-admin user and linked Patient/PharmacyUser record
// @route DELETE /api/admin/users/:id
// @access Protected (Admin only)
export const deleteUserByAdmin = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid user ID" });
        }

        const user = await User.findById(id);
        if (!user) return res.status(404).json({ message: "User not found" });
        if (user.role === "admin") {
            return res.status(400).json({ message: "Cannot delete admin account" });
        }

        await Promise.all([
            Patient.deleteOne({ user_id: user._id }),
            PharmacyUser.deleteMany({ user_id: user._id }),
            User.findByIdAndDelete(user._id)
        ]);

        res.status(200).json({ message: `Deleted user ${user.email}` });
    } catch (error) {
        console.error("deleteUserByAdmin error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};

// @desc List all pharmacies with verification status
// @route GET /api/admin/pharmacies
// @access Protected (Admin only)
export const getAllPharmacies = async (req, res) => {
    try {
        const [pharmacies, links] = await Promise.all([
            Pharmacy.find().sort({ createdAt: -1 }).lean(),
            PharmacyUser.find().populate("user_id", "name email").lean()
        ]);

        const linkMap = new Map();
        for (const l of links) {
            if (l.pharmacy_id) linkMap.set(l.pharmacy_id.toString(), l);
        }

        const enriched = pharmacies.map((p) => {
            const link = linkMap.get(p._id.toString());
            return {
                ...p,
                pharmacy_user_id: link?._id || null,
                is_verified: link ? link.is_verified : true,
                account_email: link?.user_id?.email || null
            };
        });

        res.status(200).json({ count: enriched.length, pharmacies: enriched });
    } catch (error) {
        console.error("getAllPharmacies error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};

// @desc Delete any pharmacy and its inventory & staff links
// @route DELETE /api/admin/pharmacies/:id
// @access Protected (Admin only)
export const deletePharmacyByAdmin = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid pharmacy ID" });
        }

        const pharmacy = await Pharmacy.findByIdAndDelete(id);
        if (!pharmacy) return res.status(404).json({ message: "Pharmacy not found" });

        await Promise.all([
            Inventory.deleteMany({ pharmacy_id: id }),
            PharmacyUser.deleteMany({ pharmacy_id: id })
        ]);

        res.status(200).json({ message: `Deleted pharmacy ${pharmacy.name}` });
    } catch (error) {
        console.error("deletePharmacyByAdmin error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};

// @desc Add a new medicine directly to the global Medicine catalog
// @route POST /api/admin/medicines
// @access Protected (Admin only)
export const addMedicineByAdmin = async (req, res) => {
    try {
        const { name, generic_name, brand_name, category, dosage_form, strength, manufacturer, prescription_required } = req.body;
        if (!name || !dosage_form) {
            return res.status(400).json({ message: "name and dosage_form are required" });
        }

        const med = await Medicine.create({
            name: name.trim(),
            generic_name: generic_name?.trim() || null,
            brand_name: brand_name?.trim() || null,
            category: category?.trim() || "Other",
            dosage_form: dosage_form.trim(),
            strength: strength?.trim() || null,
            manufacturer: manufacturer?.trim() || null,
            prescription_required: Boolean(prescription_required)
        });

        res.status(201).json({ message: "Medicine added to catalog", medicine: med });
    } catch (error) {
        console.error("addMedicineByAdmin error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};

// @desc Delete a medicine from the global Medicine catalog & inventory
// @route DELETE /api/admin/medicines/:id
// @access Protected (Admin only)
export const deleteMedicineByAdmin = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid medicine ID" });
        }

        const med = await Medicine.findByIdAndDelete(id);
        if (!med) return res.status(404).json({ message: "Medicine not found" });

        await Inventory.deleteMany({ medicine_id: id });
        res.status(200).json({ message: `Deleted medicine ${med.name}` });
    } catch (error) {
        console.error("deleteMedicineByAdmin error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};
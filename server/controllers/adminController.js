import mongoose from "mongoose";
import PharmacyUser from "../models/pharmacyUserModel.js";

// @desc Get all pharmacies waiting for admin approval
// @route GET /api/admin/pharmacies/pending
// @access Protected (Admin only)
export const getPendingPharmacies = async (req, res) => {
    try {
        const pending = await PharmacyUser.find({ is_verified: false })
            .populate("user_id", "name email")
            .populate("pharmacy_id", "name owner_name license_no address city pincode phone_number")
            .sort({ createdAt: -1 });

        res.status(200).json({
            count: pending.length,
            pending_pharmacies: pending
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
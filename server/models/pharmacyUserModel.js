import mongoose from "mongoose";

const phamacyUserSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true      // 1:1 with User (IS A relationship)
    },
    pharmacy_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Pharmacy",
        required: true        // PharmacyUser must belong to the Pharmacy
    },
    designation: {
        type: String,
        enum: ["Owner", "Manager", "Pharmacist", "Assistant"],
        default: "Pharmacist"
    },
    is_verified: {
        type: Boolean,
        default: false   // Admin must verify pharmacist before they can update stock
    }
}, { timestamps: true });

const PharmacyUser = mongoose.model("PharmacyUser", phamacyUserSchema)

export default PharmacyUser
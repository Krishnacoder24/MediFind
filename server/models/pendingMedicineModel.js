import mongoose from "mongoose";

const pendingMedicineSchema = new mongoose.Schema({
    detected_name: {
        type: String,
        required: true,
        trim: true
    },
    suggested_generic_name: {
        type: String,
        default: null
    },
    brand_name: {
        type: String,
        default: null
    },
    manufacturer: {
        type: String,
        default: null
    },
    category: {
        type: String,
        enum: [
            "Antibiotic", "Painkiller", "Antacid", "Antidiabetic",
            "Antihypertensive", "Antihistamine", "Vitamin", "Supplement", "Other"
        ],
        default: "Other"
    },
    dosage_form: {
        type: String,
        enum: ["Tablet", "Capsule", "Syrup", "Injection", "Cream", "Drops", "Inhaler", "Suppository", "Other"],
        default: "Tablet"
    },
    strength: {
        type: String,
        default: null
    },
    side_effects: {
        type: [String],
        default: []
    },
    contraindications: {
        type: [String],
        default: []
    },
    usage_instructions: {
        type: String,
        default: null
    },
    ai_confidence: {
        type: Number,
        min: 0,
        max: 100,
        default: 0
    },
    ai_reason: {
        type: String,
        default: null
    },
    source: {
        type: String,
        enum: ["identify", "prescription_scan"],
        default: "identify"
    },
    status: {
        type: String,
        enum: ["pending", "approved", "rejected"],
        default: "pending"
    }
}, { timestamps: true });

const PendingMedicine = mongoose.model("PendingMedicine", pendingMedicineSchema);

export default PendingMedicine;

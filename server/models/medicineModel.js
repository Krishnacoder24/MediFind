import mongoose from "mongoose";

const medicineSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    generic_name: {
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
        enum: ["Antibiotic", "Painkiller", "Antacid", "Antidiabetic",
            "Antihypertensive", "Antihistamine", "Antibiotic",
            "Vitamin", "Supplement", "Other"],
        default: "Other"
    },
    description: {
        type: String,
        default: null
    },
    dosage_form: {
        type: String,
        enum: ["Tablet", "Capsule", "Syrup", "Injection", "Cream", "Drops", "Inhaler", "Suppository", "Other"],
        default: "Tablet"
    },
    strength: {
        type: String,         // e.g. "500mg", "10ml", "5%"
        default: null
    },
    side_effects: {
        type: [String],        // multi-valued
        default: []
    },
    contraindications: {
        type: [String],       // multi-valued
        default: []
    },
    usage_instructions: {
        type: String,
        default: null
    },
    prescription_required: {
        type: Boolean,
        default: false
    }
}, { timestamps: true })



const Medicine = mongoose.model("Medicine", medicineSchema);

export default Medicine;
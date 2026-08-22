import mongoose from "mongoose";

const patientMedicineSchema = new mongoose.Schema({
    patient_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Patient",
        required: true
    },
    medicine_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Medicine",
        required: true
    },
    type: {
        type: String,
        enum: ["scheduled", "as_needed", "saved"],
        required: true
    },
    quantity_remaining: {
        type: Number,
        default: 0
    },
    low_quantity_threshold: {
        type: Number,
        default: 5         // Patient gets alert when stock drops below this
    },
    morning_time: {
        type: String,
        default: null
    },
    afternoon_time: {
        type: String,
        default: null
    },
    evening_time: {
        type: String,
        default: null
    },
    start_date: {
        type: Date,
        default: null
    },
    end_date: {
        type: Date,
        default: null
    },
    is_active: {
        type: Boolean,
        default: true
    },
    notes: {
        type: String,
        default: null
    }
}, { timestamps: true });

const PatientMedicine = mongoose.model("PatientMedicine", patientMedicineSchema);
export default PatientMedicine
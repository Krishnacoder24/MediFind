import mongoose from "mongoose";


const patientMedicalHistorySchema = new mongoose.Schema({
    patient_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Patient",
        required: true
    },
    disease_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Disease",
        required: true
    },
    diagnosed_date: {
        type: Date,
        default: null
    },
    severity: {
        type: String,
        enum: ["mild", "moderate", "severe"],
        default: null
    },
    is_current: {
        type: Boolean,
        default: true         // false = cured/past condition
    },
    doctor_name: {
        type: String,
        default: null
    },
    notes: {
        type: String,
        default: null
    }
}, { timestamps: true })

const PatientMedicalHistory = mongoose.model("PatientMedicalHistory", patientMedicalHistorySchema);
export default PatientMedicalHistory
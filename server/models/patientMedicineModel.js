import mongoose, { mongo } from "mongoose";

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
    }
})
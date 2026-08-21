import mongoose from "mongoose";

const advanceIntimationSchema = new mongoose.Schema({
    patient_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Patient",
        required: true
    },
    pharmacy_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Pharmacy",
        required: true
    },
    medicine_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Medicine",
        required: true
    },
    quantity_requested: {
        type: Number,
        required: true,
        min: 1
    },
    status: {
        type: String,
        enum: ["pending", "confirmed", "ready", "collected", "cancelled"],
        default: "pending"
    },
    expected_arrival: {
        type: Date,
        default: null       // when the patient expects to arrive
    },
    notes: {
        type: String,
        default: null
    }
}, { timestamps: true });


const AdvanceIntimation = mongoose.model("AdvanceIntimation", advanceIntimationSchema)

export default AdvanceIntimation
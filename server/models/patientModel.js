import mongoose from "mongoose";

const patientSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
        unique: true    // 1:1 with User (Is a relationship)
    },
    date_of_birth: {
        type: Date,
        default: null
    },
    gender: {
        type: String,
        enum: ["male", "female", "other"],
        default: null
    },
    blood_group: {
        type: String,
        enum: ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"],
        default: null
    },
    city: {
        type: String,
        default: null
    },
    pincode: {
        type: String,
        default: null
    },
    prefered_language: {
        type: String,
        default: "English"
    },
    emergency_contact: {
        type: [String],
        default: []
    }
}, { timestamps: true });

const Patient = mongoose.model("Patient", patientSchema);

export default Patient;
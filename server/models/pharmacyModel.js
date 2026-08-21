import mongoose from "mongoose";

const pharmacySchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        trim: true
    },
    owner_name: {
        type: String,
        required: true,
        trim: true
    },
    license_no: {
        type: String,
        required: true,
        unique: true
    },
    email: {
        type: String,
        default: null
    },
    phone_number: {
        type: [String],     // multi-valued (double oval in ER)
        default: []
    },
    address: {
        type: String,
        required: true
    },
    city: {
        type: String,
        required: true
    },
    pincode: {
        type: String,
        required: true
    },
    latitude: {
        type: Number,
        required: true     // needed for live map/ nearby search
    },
    longitude: {
        type: Number,
        required: true    // needed for live map/nearby search
    },
    opening_time: {
        type: String,
        default: "09:00"
    },
    closing_time: {
        type: String,
        default: "21:00"
    },
    hours_type: {
        type: String,
        enum: ["24/7", "Fixed", "Variable"],
        default: "Fixed"
    },
    is_active: {
        type: Boolean,
        default: true
    }
}, { timestamps: true });

const Pharmacy = mongoose.model("Pharmacy", pharmacySchema);

export default Pharmacy;
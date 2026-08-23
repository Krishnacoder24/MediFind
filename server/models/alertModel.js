import mongoose from "mongoose"

const alertSchema = new mongoose.Schema({
    receiver_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    medicine_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Medicine",
        required: true
    },
    pharmacy_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Pharmacy",
        default: null            // nullable- patient alerts have no pharmacy
    },
    alert_type: {
        type: String,
        enum: ["low_stock_patient", "low_stock_pharmacist", "restock_available", "advance_intimation"],
        required: true,
    },
    message: {
        type: String,
        required: true
    },
    is_read: {
        type: Boolean,
        default: false
    }
}, { timestamps: true });

const Alert = mongoose.model("Alert", alertSchema);

export default Alert;
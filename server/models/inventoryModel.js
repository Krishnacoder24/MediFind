import mongoose from "mongoose";

const inventorySchema = new mongoose.Schema({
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
    quantity_in_stock: {
        type: Number,
        required: true,
        min: 0,
        default: 0
    },
    low_stock_threshold: {
        type: Number,
        default: 30
    },
    price: {
        type: Number,
        required: true,
    },
    is_available: {
        type: Boolean,
        default: true
    },
    expiry_date: {
        type: Date,
        required: true
    },
    last_updated: {
        type: Date,
        default: Date.now
    }
}, { timestamps: true });

// Same medicine can't have 2 entries at same pharmacy
inventorySchema.index({ pharmacy_id: 1, medicine_id: 1 }, { unique: true });

const Inventory = mongoose.model("Inventory", inventorySchema);

export default Inventory


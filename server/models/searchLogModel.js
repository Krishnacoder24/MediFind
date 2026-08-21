import mongoose from "mongoose";

const searchLogSchema = new mongoose.Schema({
    medicine_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Medicine",
        required: true
    },
    searched_by: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        default: null       // nullable - guest searches have no user
    },
    city: {
        type: String,
        default: null
    },
    pincode: {
        type: String,
        default: null
    },
    latitude: {
        type: Number,
        default: null
    },
    longitude: {
        type: Number,
        default: null
    },
    source: {
        type: String,
        enum: ["web", "mobile", "guest"],
        default: "web"
    },
    found_nearby: {
        type: Boolean,
        default: false        // was the medicine found in nearby stock
    },
    searched_at: {
        type: Date,
        default: Date.now
    }
}, { timestamps: false })             // timestamp is already set in searched_at


const SearchLog = mongoose.model("SearchLog", searchLogSchema);

export default SearchLog
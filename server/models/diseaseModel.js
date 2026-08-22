import mongoose from "mongoose"

const diseaseSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
        unique: true,
        trim: true
    },
    description: {
        type: String,
        default: null
    },
    category: {
        type: String,
        enum: ["Chronic", "Acute", "Infectious", "Lifestyle", "Other"],
        default: "Other"
    },
    symptoms: {
        type: [String],   // multi-valued
        default: []
    }
}, { timestamps: true })

const Disease = mongoose.model("Disease", diseaseSchema);

export default Disease
import mongoose from "mongoose";

const drugInteractionSchema = new mongoose.Schema({
    drug_a: {
        type: String,
        required: true,
        lowercase: true,
        trim: true
    },
    drug_b: {
        type: String,
        required: true,
        lowercase: true,
        trim: true
    },
    severity: {
        type: String,
        enum: ["minor", "moderate", "major"],
        required: true
    },
    description: {
        type: String,
        required: true
    },
    ai_confidence: {
        type: Number,
        min: 0,
        max: 100,
        default: null
    },
    ai_reason: {
        type: String,
        default: null
    },
    verified_by: {
        type: String,
        enum: ["keyword", "ai", "admin"],
        default: "ai"
    },
    needs_review: {
        type: Boolean,
        default: false
    },
    source: {
        type: String,
        default: "OpenFDA"
    }
}, { timestamps: true });

drugInteractionSchema.index({ drug_a: 1, drug_b: 1 }, { unique: true });

const DrugInteraction = mongoose.model("DrugInteraction", drugInteractionSchema);

export default DrugInteraction;

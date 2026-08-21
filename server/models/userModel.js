import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
    user_id: {
        type: mongoose.Schema.Types.ObjectId,
        auto: true
    },
    name: {
        type: String,
        required: true,
        trim: true
    },
    email: {
        type: String,
        required: true,
        unique: true,
        lowercase: true
    },
    password_hash: {
        type: String,
        required: true,
    },
    role: {
        type: String,
        enum: ["patient", "pharmacist", "admin"],
        required: true
    },
    phone_no: {
        type: [String],
        default: []
    },
    is_active: {
        type: Boolean,
        default: true
    },
    profile_picture: {
        type: String,
        default: null
    },
    last_login: {
        type: Date,
        default: null
    }

}, { timestamps: true });

const User = mongoose.model("User", userSchema);

export default User;
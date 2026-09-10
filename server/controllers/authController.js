import User from "../models/userModel.js";

// @desc Get current logged-in user profile
// @route GET /api/auth/me
// @access Protected (requires JWT - works for all roles)

export const getMe = async (req, res) => {
    try {
        // req.user.user_id   is set by the protect middleware
        const user = await User.findById(req.user.user_id).select("-password_hash");
        if (!user) return res.status(404).json({ message: "User not found" });

        res.status(200).json({ user });
    }
    catch (error) {
        console.error("GetMe error:", error.message);
        res.status(500).json({ message: "Server Error" });

    }
}
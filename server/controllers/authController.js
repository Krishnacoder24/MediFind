import User from "../models/userModel.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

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



// @desc Login an admin user
// @route POST /api/auth/admin/login
export const loginAdmin = async (req, res) => {
    try {
        const { email, password } = req.body;
        const user = await User.findOne({ email, role: "admin" });
        if (!user) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            return res.status(401).json({ message: "Invalid email or password" });
        }

        const token = jwt.sign(
            { user_id: user._id, role: user.role },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        res.status(200).json({
            message: "Admin login successful",
            token,
            user: { id: user._id, name: user.name, email: user.email, role: user.role }
        });
    } catch (error) {
        console.error("Admin login error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};
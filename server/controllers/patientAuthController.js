import User from "../models/userModel.js";
import Patient from "../models/patientModel.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

// @desc   Register a new patient 
// @route POST  /api/auth/patient/register

export const registerPatient = async (req, res) => {

    try {
        // Extract data from the incoming request
        const { name, email, phone, password, city, pincode, preferred_language } = req.body;

        // Check if a user with this email already exists
        const userExists = await User.findOne({ email });
        if (userExists) return res.status(400).json({ message: "User already exists with this email" });

        // Scramble (Hash) the password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Save the new user to the database
        const newUser = await User.create({
            name: name,
            email: email,
            password_hash: hashedPassword,
            role: 'patient',
            phone_no: phone ? [phone] : []
        });

        // Create the linked Patient profile for this user
        await Patient.create({
            user_id: newUser._id,
            city: city || null,
            pincode: pincode || null,
            prefered_language: preferred_language || "English"
        });

        // Generate a 7-day JWT token so the patient is logged in immediately
        const token = jwt.sign(
            { user_id: newUser._id, role: newUser.role },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        // Send token and user info to the frontend
        res.status(201).json({
            message: "Patient registered successfully",
            token,
            user: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email,
                role: newUser.role
            }
        });
    }
    catch (error) {
        console.error("Registration error: ", error.message);
        res.status(500).json({ message: "Server Error" });
    }
}


// @desc   Login a patient
// @route  POST  /api/auth/patient/login

export const loginPatient = async (req, res) => {
    try {
        // Extract email and password from the request
        const { email, password } = req.body;

        // Check if a user with this email exist in the database
        const user = await User.findOne({ email, role: "patient" });
        if (!user) return res.status(401).json({
            message: "Invalid email or password"
        });

        // Compare the password they typed with the hashed one in the database
        const isPasswordCorrect = await bcrypt.compare(password, user.password_hash);
        if (!isPasswordCorrect) {
            return res.status(401).json({
                message: "Invalid email or password"
            });
        }

        // Generate a JWT Token (the digital ID badge)
        const token = jwt.sign({
            user_id: user._id,
            role: user.role         // Payload (what we store inside the badge)
        },
            process.env.JWT_SECRET,     // Secret signature stamp
            { expiresIn: "7d" }           // Badge expires in 7 days
        );

        // Send the token back to the frontend
        res.status(200).json({
            message: "Login successful",
            token: token,
            user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    }
    catch (error) {
        console.log("Login error: ", error.message);
        res.status(500).json({ message: "Server Error" });

    }
}
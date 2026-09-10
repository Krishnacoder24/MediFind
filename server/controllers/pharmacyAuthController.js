import User from "../models/userModel.js";
import Pharmacy from "../models/pharmacyModel.js"
import PharmacyUser from "../models/pharmacyUserModel.js";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";


// @desc  Register a new pharmacy (Owner)
// @route   POST /api/auth/pharmacy/register

export const registerPharmacy = async (req, res) => {
    try {
        const { name, email, password, pharmacy_name, owner_name, license_no, address, city, pincode, latitude, longitude, phone_number } = req.body;


        // Check if email already exists
        const userExists = await User.findOne({ email });
        if (userExists) return res.status(400).json({ message: "User already exists with this email" });

        // Check if license number already registered
        const licenseExists = await Pharmacy.findOne({ license_no });
        if (licenseExists) return res.status(400).json({ message: "Pharmacy with this license number already exists" });

        // Hash the password
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        // Create user (role = pharmacist)
        const newUser = await User.create({
            name,
            email,
            password_hash: hashedPassword,
            role: "pharmacist"
        });

        // Create Pharmacy
        const newPharmacy = await Pharmacy.create({
            name: pharmacy_name,
            owner_name,
            license_no,
            address,
            city,
            pincode,
            latitude,
            longitude,
            phone_number: phone_number ? [phone_number] : []
        });


        // Create PharmacyUser - links Users Pharmacy
        // is_verified: false by default, Admin must approve Owner

        await PharmacyUser.create({
            user_id: newUser._id,
            pharmacy_id: newPharmacy._id,
            designation: "Owner"
        })


        // No token - account not verified yet
        res.status(201).json({
            message: "Pharmacy registered successfully. Awaiting admin approval.",
            user: {
                id: newUser._id,
                name: newUser.name,
                email: newUser.email,
                role: newUser.role
            },
            pharmacy: {
                id: newPharmacy._id,
                name: newPharmacy.name,
                license_no: newPharmacy.license_no
            }
        });

    }
    catch (error) {
        console.error("Pharmacy registration error: ", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};


// @desc   Login a pharmacy user (Owner or staff)
// @route  POST  /api/auth/pharmacy/login

export const loginPharmacy = async (req, res) => {
    try {
        // Find user by email with role pharmacist
        const { email, password } = req.body;
        const user = await User.findOne({ email, role: "pharmacist" });
        if (!user) return res.status(401).json({ message: "Invalid email or password" })

        // Compare passwords
        const isPasswordCorrect = await bcrypt.compare(password, user.password_hash);
        if (!isPasswordCorrect) return res.status(401).json({ message: "Invalid email or password" });

        // Find linked PharmacyUser
        const pharmacyUser = await PharmacyUser.findOne({ user_id: user._id })
        if (!pharmacyUser) return res.status(404).json({ message: "Pharmacy profile not found" });

        // Check verification 
        // Owner: Verified by Admin | Staff: verified by Owner
        if (!pharmacyUser.is_verified) return res.status(403).json({ message: "Your account is pending approval. Please wait for verification" });

        // Generate JWT - include pharmacy_id for future API calls
        const token = jwt.sign({
            user_id: user._id,
            role: user.role,
            pharmacy_id: pharmacyUser.pharmacy_id,
            designation: pharmacyUser.designation
        },
            process.env.JWT_SECRET,
            { expiresIn: "7d" }
        );

        res.status(200).json({
            message: "Login successful", token, user: {
                id: user._id,
                name: user.name,
                email: user.email,
                role: user.role,
                designation: pharmacyUser.designation,
                pharmacy_id: pharmacyUser.pharmacy_id
            }
        });

    }
    catch (error) {
        console.error("Pharmacy login error: ", error.message);
        res.status(500).json({ message: "Server Error" });
    }
}
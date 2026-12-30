import jwt from "jsonwebtoken";

export const protect = (req, res, next) => {
    // Grab the Authorization header
    const authHeader = req.headers["authorization"];

    // Check if the header exist and starts with "Bearer "
    if (!authHeader || !authHeader.startsWith("Bearer")) {
        return res.status(401).json({ message: "No token, authorization denied" })
    }

    // Extract just the token part (remove "Bearer " prefix)
    const token = authHeader.split(" ")[1];

    // Verify the token
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        req.user = decoded;       // Attach decoded payload to req.user
        next();           // Pass control to the next handler
    }
    catch (error) {
        return res.status(401).json({
            message: "Token is not valid or expired"
        })
    }
}



// Allows users with role: "patient" or "admin"
// Must be used AFTER protect middleware

export const restrictToPatient = (req, res, next) => {
    if (req.user.role !== "patient" && req.user.role !== "admin") {
        return res.status(403).json({
            message: "Access denied. This route is for patients only."
        });
    }
    next();
}


// Allows users with role: "pharmacist" or "admin"
// Must be used AFTER protect middleware

export const restrictToPharmacy = (req, res, next) => {
    if (req.user.role !== "pharmacist" && req.user.role !== "admin") {
        return res.status(403).json({
            message: "Access denied. This route is for pharmacy users only."
        });
    }
    next();
}



// Only allows users with role: "admin"
export const restrictToAdmin = (req, res, next) => {
    if (req.user.role !== "admin") {
        return res.status(403).json({
            message: "Access denied. Admin privileges required."
        });
    }
    next();
};
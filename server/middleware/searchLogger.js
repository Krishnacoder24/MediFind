import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import SearchLog from "../models/searchLogModel.js";

// @desc Middleware to automatically log medicine search & availability requests to SearchLog
export const searchLogger = (req, res, next) => {
    // 1. Optional JWT check: capture user_id if logged in, otherwise log as guest
    let userId = null;
    let source = "guest";

    const authHeader = req.headers["authorization"];
    if (authHeader && authHeader.startsWith("Bearer ")) {
        try {
            const token = authHeader.split(" ")[1];
            const decoded = jwt.verify(token, process.env.JWT_SECRET);
            userId = decoded.user_id || null;
            source = req.headers["x-client-source"] || "web";
        } catch {
            // Invalid/expired token on a public route — still allow request as guest
            userId = null;
            source = "guest";
        }
    }

    // 2. Wrap res.json so we can read the response data without delaying the user
    const originalJson = res.json.bind(res);

    res.json = (data) => {
        // Send the response to the client immediately
        const result = originalJson(data);

        // Log asynchronously only on successful responses
        if (res.statusCode === 200 && data) {
            const medicineId =
                data?.medicine?._id ||
                data?.local_results?.data?.[0]?._id ||
                data?.recommended_medicines?.[0]?.medicine_id?._id ||
                (mongoose.Types.ObjectId.isValid(req.params?.id) ? req.params.id : null);

            if (medicineId) {
                const lat = parseFloat(req.query?.lat);
                const lng = parseFloat(req.query?.lng);

                SearchLog.create({
                    medicine_id: medicineId,
                    searched_by: userId,
                    city: req.query?.city || data?.pharmacies?.[0]?.city || null,
                    pincode: req.query?.pincode || null,
                    latitude: Number.isFinite(lat) ? lat : null,
                    longitude: Number.isFinite(lng) ? lng : null,
                    source,
                    found_nearby: typeof data?.count === "number" ? data.count > 0 : false
                }).catch((err) => {
                    console.error("SearchLog save error:", err.message);
                });
            }
        }

        return result;
    };

    next();
};
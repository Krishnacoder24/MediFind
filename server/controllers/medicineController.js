import Medicine from "../models/medicineModel.js"
import { fetchFromOpenFDA } from "../services/openFdaService.js"

// @desc Search medicines by name or generic_name
// @route GET /api/medicines/search?q=paracetamol
// @access Public (no login needed to search medicines)

export const searchMedicines = async (req, res) => {
    try {
        // Step A: Extract the search query from URL
        const query = req.query.q;

        // Step B: Validate - don't allow empty search
        if (!query || query.trim() === "") {
            return res.status(400).json({ message: "Search query is required. Use ?q=medicinename" })
        }

        // Step C: Search MongoDB (case-insensitive using regex)
        // Looks in both 'name' AND 'generic_name' fields
        const localResults = await Medicine.find({
            $or: [
                { name: { $regex: query, $options: "i" } },
                { generic_name: { $regex: query, $options: "i" } },
                { brand_name: { $regex: query, $options: "i" } }
            ]
        }).limit(10)

        // Step D: Call OpenFDA API for richer details
        const openFdaResults = await fetchFromOpenFDA(query);

        // Step E: Return merged response
        res.status(200).json({
            query: query,
            local_results: {
                count: localResults.length,
                source: "Medifind Database",
                data: localResults
            },
            openFDA_results: {
                count: openFdaResults.length,
                source: "OpenFDA",
                data: openFdaResults
            }
        });
    }
    catch (error) {
        console.error("Medicines search error:", error.message);
        res.status(500).json({ message: "Server Error" })
    }
}
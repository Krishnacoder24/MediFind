import Medicine from "../models/medicineModel.js"
import { fetchFromOpenFDA } from "../services/openFdaService.js"
import { fetchMedicineInfo } from "../services/fdaService.js";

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


// @desc Get detailed medicine info from OpenFDA by MongoDB medicine ID
// @route GET /api//medicines/:id/info
// @access Public

export const getMedicineInfo = async (req, res) => {
    try {
        // Step A: Get the MongoDB :id from the URL
        const { id } = req.params;

        // Step B: Find the medicine in MongoDB
        const medicine = await Medicine.findById(id);

        // Step C: If medicine doesn't exist in our database -> 404
        if (!medicine) return res.status(404).json({
            message: "Medicine not found in Medifind database"
        });

        // Step D: Use generic_name for OpenFDA lookup (more accurate than brand name)
        // Fallback to name if generic_name is null
        const nameForFDA = medicine.generic_name || medicine.name;

        // Step E: Fetch detailed info from OpenFDA
        const fdaInfo = await fetchMedicineInfo(nameForFDA);

        // Step F: Return combined response - our DB data + OpenFDA clinical data
        res.status(200).json({
            medicine: {
                _id: medicine._id,
                name: medicine.name,
                generic_name: medicine.generic_name,
                brand_name: medicine.brand_name,
                manufacturer: medicine.manufacturer,
                category: medicine.category,
                dosage_form: medicine.dosage_form,
                strength: medicine.strength,
                prescription_required: medicine.prescription_required,
            },
            clinical_info: fdaInfo || { message: "No clinical data available from OpenFDA for this medicine" }
        });
    }
    catch (error) {
        console.error("getMedicineInfo error: ", error.message);
        res.status(500).json({
            message: "Server Error"
        })

    }
}
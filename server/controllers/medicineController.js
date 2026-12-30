import Medicine from "../models/medicineModel.js"
import { fetchFromOpenFDA } from "../services/openFdaService.js"
import { fetchMedicineInfo,checkPairInteraction } from "../services/fdaService.js";
import mongoose from "mongoose";
import Inventory from "../models/inventoryModel.js";
import  {identifyMedicineFromImage, suggestMedicineEnrichment,explainMedicineSimplyWithAI} from "../services/aiService.js"
import PendingMedicine from "../models/pendingMedicineModel.js";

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



// @desc Check drug-drug interactions for a comma-separated list of medicines
// @route GET /api/medicines/interactions?drugs=paracetamol,ibuprofen
// @access Public

export const checkDrugInteractions = async(req,res)=>{
    try{
        const drugsParam = req.query.drugs;

        if(!drugsParam || drugsParam.trim()===""){
            return res.status(400).json({
                message:"Please provide at least two drugs. Example:?drugs=paracetamol,ibuprofen"
            });
        }

        // Split,trim,remove empties and deduplicate (case-insensitive)
        const seen = new Set();
        const drugs = [];
        for(const item of drugsParam.split(",")){
            const cleaned = item.trim();
            if(cleaned && !seen.has(cleaned.toLowerCase())){
                seen.add(cleaned.toLowerCase());
                drugs.push(cleaned);
            }
        } 

        if(drugs.length<2){
            return res.status(400).json({
                message:"At least two distinct drugs are required to check interaction"
            });
        }

        const pairPromises = [];
        for(let i = 0;i<drugs.length;i++){
            for(let j = i+1;j<drugs.length;j++){
                pairPromises.push(checkPairInteraction(drugs[i],drugs[j]));
            }
        }

        // Run all OpenFDA pair checks in parallel and keep only found interactions
        const results = await Promise.all(pairPromises);
        const interactions = results.filter((item)=> item!== null);

        if(interactions.length===0){
            return res.status(200).json({
                drugs,
                interactions_found:0,
                message:"no interactions found",
                interactions:[]
            });
        }

        res.status(200).json({
            drugs,
            interactions_found:interactions.length,
            interactions
        });
    }
    catch(error){
        console.error("CheckDrugInteractions error.",error.message);
        res.status(500).json({message:"Server Error"});
    }

};







/////////////////////////////////////////////////////////////////////////////////////////////////

// Haversine formula: Calculate distance between two lat/lng coordinates in km
const calculateDistanceKm = (lat1,lng1,lat2,lng2) =>{
    const EARTH_RADIUM_KM = 6371;
    const toRad = (deg)=> (deg * Math.PI)/180;

    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);

    const a = Math.sin(dLat/2)**2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng/2) ** 2

    const c = 2 * Math.atan2(Math.sqrt(a),Math.sqrt(1-a));
    return EARTH_RADIUM_KM * c;
};


// Compute readable stock_Status from Inventory fields
const getStockStatus = (item) =>{
    if(!item.is_available || item.quantity_in_stock<=0) return "out_of_stock";
    if(item.quantity_in_stock<=item.low_stock_threshold) return "low_stock";
    return "in_stock";
};



// @desc Get nearby pharmacy availability for a medicine sorted by distance
// @route GET /api/medicines/:id/availability?lat=23.02&lng=72.57&radius=5
// @access Public
export const getMedicineAvailability = async(req,res) =>{
    try{
        const {id} = req.params;

        // 1. Validate MongoDB ObjectId
        if(!mongoose.Types.ObjectId.isValid(id)){
            return res.status(400).json({message:"Invalid medicine ID"});
        }

        // Pare and validate location query params
        const lat = parseFloat(req.query.lat);
        const lng = parseFloat(req.query.lng);
        const radius = req.query.radius!== undefined? parseFloat(req.query.radius):5;

        if(!Number.isFinite(lat) || !Number.isFinite(lng)){
            return res.status(400).json({
                  message: "Valid lat and lng query parameters are required. Example:?lat=23.02&lng=72.57&radius=5"
            });
        }

        if (!Number.isFinite(radius) || radius <= 0) {
            return res.status(400).json({ message: "radius must be a positive number (in km)" });
        }


        // 3. Check medicine exists
        const medicine = await Medicine.findById(id).select("name generic_name");
        if(!medicine){
            return res.status(404).json({message:"Medicine not found in Medifind database"});
        }

        // 4. Query Inventory and "JOIN" Pharmacy detail via .populate()
        const inventoryRecords = await Inventory.find({medicine_id:id}).populate("pharmacy_id");

        // 5. Compute distance,filter by radius, and sort nearest-first
        const nearbyPharmacies = inventoryRecords
           .filter((item)=> item.pharmacy_id && item.pharmacy_id.is_active)
           .map((item)=>{
                const pharmacy = item.pharmacy_id;
                const distance = calculateDistanceKm(lat,lng,pharmacy.latitude,pharmacy.longitude);

                return {
                    pharmacy_id: pharmacy._id,
                    name: pharmacy.name,
                    distance: Number(distance.toFixed(2)),
                    stock_status: getStockStatus(item),
                    quantity_in_stock: item.quantity_in_stock,
                    price: item.price,
                    phone: pharmacy.phone_number,
                    hours_type: pharmacy.hours_type,
                    opening_time: pharmacy.opening_time,
                    closing_time: pharmacy.closing_time,
                    address: pharmacy.address,
                    city: pharmacy.city,
                    latitude: pharmacy.latitude,
                    longitude: pharmacy.longitude,
                };
           })
           .filter((entry)=> entry.distance<=radius)
           .sort((a,b)=> a.distance-b.distance);

           res.status(200).json({
            medicine:{
                _id:medicine._id,
                name:medicine.name,
                generic_name:medicine.generic_name
            },
            location:{lat,lng,radius_km:radius},
            count:nearbyPharmacies.length,
            pharmacies:nearbyPharmacies
           });
    }
    catch(error){
        console.error("getMedicineAvalability error:",error.message);
        res.status(500).json({message:"Server Error"});   
    }
}


// @desc Identify a medicine from an uploaded packaging photo and match against DB
// @route POST /api/medicines/identify
// @access Public

export const identifyMedicine = async(req,res)=>{
    try{
        if(!req.file){
            return res.status(400).json({
                message:"Please upload an image file using the 'image' field"
            });
        }

        const aiResult = await identifyMedicineFromImage(req.file.buffer,req.file.mimetype);

        if(aiResult.error || !aiResult.name){
            return res.status(422).json({
                message:aiResult.error || "Could not identify medicine from the image"
            });
        }

        // Search MongoDB Medicine collection for the identified name
        const matches = await Medicine.find({
            $or:[
                {name:{$regex:aiResult.name,$options:"i"}},
                {generic_name:{$regex:aiResult.name,$options:"i"}},
                {brand_name:{$regex:aiResult.name,$options:"i"}}
            ]
        }).limit(5);

        let pendingReview = null;

        // If unmatched in DB, let AI + OpenFDA pre-fill a PendingMedicine draft for 1-click admin approval
        if (matches.length === 0) {
            const existingPending = await PendingMedicine.findOne({
                detected_name: { $regex: `^${aiResult.name.trim()}$`, $options: "i" },
                status: "pending"
            });

            if (existingPending) {
                pendingReview = existingPending;
            } else {
                const enriched = await suggestMedicineEnrichment(aiResult);
                const lookupName = enriched.suggested_generic_name || aiResult.name;
                const fdaMatches = await fetchFromOpenFDA(lookupName);
                const fdaFirst = fdaMatches[0] || {};

                pendingReview = await PendingMedicine.create({
                    detected_name: aiResult.name,
                    suggested_generic_name: enriched.suggested_generic_name || fdaFirst.generic_name || null,
                    brand_name: aiResult.name,
                    manufacturer: aiResult.manufacturer || fdaFirst.manufacturer || null,
                    category: enriched.category || "Other",
                    dosage_form: enriched.dosage_form || "Tablet",
                    strength: aiResult.dosage || null,
                    side_effects: Array.isArray(fdaFirst.side_effects) ? fdaFirst.side_effects.slice(0, 10) : [],
                    contraindications: Array.isArray(fdaFirst.contraindications) ? fdaFirst.contraindications.slice(0, 10) : [],
                    usage_instructions: fdaFirst.usage_instructions || null,
                    ai_confidence: enriched.confidence ?? 0,
                    ai_reason: enriched.reason || null,
                    source: "identify",
                    status: "pending"
                });
            }
        }

        res.status(200).json({
            identified: aiResult,
            matches_found:matches.length,
            medicines:matches,
            availability_trigger: matches.length > 0? `/api/medicines/${matches[0]._id}/availability`: null,
            pending_review: pendingReview ? {
                id: pendingReview._id,
                status: pendingReview.status,
                suggested_generic_name: pendingReview.suggested_generic_name,
                ai_confidence: pendingReview.ai_confidence,
                message: "Medicine not in catalog yet; AI draft queued for admin approval."
            } : null
        });
    }
    catch(error){
        console.error("IdentifyMedicine error",error.message);
        res.status(500).json({message:"Server Error"});
    }
};





// @desc Get plain-English medicine explanation via Gemini AI
// @route GET /api/medicines/:id/explain
// @access Public
export const explainMedicineSimply = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid medicine ID" });
        }

        const medicine = await Medicine.findById(id);
        if (!medicine) {
            return res.status(404).json({ message: "Medicine not found in Medifind database" });
        }

        const lang = req.query.lang || "en";
        const clinicalInfo = await fetchMedicineInfo(medicine.generic_name || medicine.name);
        const simple = await explainMedicineSimplyWithAI(medicine, clinicalInfo, lang);

        res.status(200).json({
            medicine_id: medicine._id,
            name: medicine.name,
            simple_explanation: simple
        });
    } catch (error) {
        console.error("explainMedicineSimply error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};
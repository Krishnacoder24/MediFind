import mongoose from "mongoose";
import Disease from "../models/diseaseModel.js";
import MedicineDisease from "../models/medicineDiseaseModel.js";
import { analyzeSymptomsWithAI } from "../services/aiService.js";

// @desc List or search diseases/symptoms publicly
// @route GET /api/diseases?q=fever
// @access Public
export const getAllDiseases = async (req, res) => {
    try {
        const q = req.query.q?.trim();
        const filter = q
            ? {
                  $or: [
                      { name: { $regex: q, $options: "i" } },
                      { description: { $regex: q, $options: "i" } },
                      { symptoms: { $regex: q, $options: "i" } }
                  ]
              }
            : {};

        const diseases = await Disease.find(filter).sort({ name: 1 });
        res.status(200).json({ count: diseases.length, diseases });
    } catch (error) {
        console.error("getAllDiseases error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};

// @desc Get all recommended medicines for a specific disease
// @route GET /api/diseases/:id/medicines
// @access Public
export const getDiseaseMedicines = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid disease ID" });
        }

        const disease = await Disease.findById(id);
        if (!disease) {
            return res.status(404).json({ message: "Disease not found" });
        }

        const links = await MedicineDisease.find({ disease_id: id }).populate(
            "medicine_id",
            "name generic_name brand_name dosage_form strength prescription_required"
        );

        res.status(200).json({
            disease,
            count: links.length,
            medicines: links
        });
    } catch (error) {
        console.error("getDiseaseMedicines error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};

// @desc AI-powered natural language symptom checker + medicine suggestions
// @route POST /api/diseases/symptom-check
// @access Public
export const symptomChecker = async (req, res) => {
    try {
        const { symptoms } = req.body;
        if (!symptoms || symptoms.trim() === "") {
            return res.status(400).json({ message: "Please describe your symptoms" });
        }

        const allDiseases = await Disease.find().select("name");
        const diseaseNames = allDiseases.map((d) => d.name);

        const aiResult = await analyzeSymptomsWithAI(symptoms, diseaseNames);
        const matchedNames = Array.isArray(aiResult.matched_diseases) ? aiResult.matched_diseases : [];

        const matchedDocs = await Disease.find({
            name: { $in: matchedNames }
        }).select("_id name category");

        const diseaseIds = matchedDocs.map((d) => d._id);
        const recommendedMedicines =
            diseaseIds.length > 0
                ? await MedicineDisease.find({ disease_id: { $in: diseaseIds } })
                      .populate("disease_id", "name")
                      .populate("medicine_id", "name generic_name brand_name dosage_form strength prescription_required")
                : [];

        res.status(200).json({
            symptoms,
            ai_analysis: {
                matched_diseases: matchedDocs,
                advice: aiResult.advice || null,
                see_doctor_if: aiResult.see_doctor_if || null,
                disclaimer: "Informational only. Always consult a qualified doctor or pharmacist."
            },
            recommended_medicines: recommendedMedicines
        });
    } catch (error) {
        console.error("symptomChecker error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};
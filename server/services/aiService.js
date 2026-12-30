import { GoogleGenAI } from "@google/genai";
import { config } from "dotenv";
import { response } from "express";

let aiClient = null;

// Lazily Initialize the Gemini client after dotenv:config() has loaded.env
const getAIClient = () =>{
  if(!process.env.GEMINI_API_KEY){
    throw new Error("GEMINI_API_KEY is missing in .env");
  }

  if(!aiClient){
    aiClient = new GoogleGenAI({apiKey:process.env.GEMINI_API_KEY});
  }

  return aiClient;
}


// @desc Base helper to send a text prompt to Gemini
// @param {string} prompt - User/task prompt
// @param {string} [systemInstruction] - Optional system role instructions

export const generateAIResponse = async(prompt,systemInstruction="")=>{
  try{
    const ai = getAIClient();

    const response = await ai.models.generateContent({
      model:"gemini-3.5-flash-lite",
      contents:prompt,
      config:systemInstruction?{systemInstruction}:undefined
    });

    return response.text;
  }
  catch(error){
    console.error("Gemini AI error:",error.message);
    throw error;
  }
};


const MEDICINE_IDENTIFY_PROMPT =
    "You are a medicine identification assistant. Analyze this medicine packaging image and extract: medicine name, manufacturer if visible, dosage strength if visible. Return ONLY a JSON object: { name: string, manufacturer: string|null, dosage: string|null }. If you cannot identify a medicine, return { error: string }.";


// @desc Identify medicine details from an uploaded packaging image using Gemini Vision
export const identifyMedicineFromImage = async(imageBuffer,mimeType)=>{
  try{
    const ai = getAIClient();
    const base64Image = imageBuffer.toString("base64");

    const response = await ai.models.generateContent({
      model:"gemini-3.5-flash-lite",
      contents:[
        {
          inlineData:{
            mimeType,
            data:base64Image
          }
        },
        "Identify the medicine from this packaging image"
      ],
      config:{
        systemInstruction:MEDICINE_IDENTIFY_PROMPT,
        responseMimeType:"application/json"
      }
    });

    return JSON.parse(response.text);
  }
  catch(error){
    console.error("Gemini image identification error:",error.message);
    throw error;
  }
};



const PRESCRIPTION_OCR_PROMPT =
    "You are a prescription reading assistant. Extract all medicine names from this handwritten or printed doctor's prescription. Return ONLY a JSON array of medicine names: [string]. If no medicines found, return [].";


// Extract medicine name from a prescription image using Gemini Vision
export const extractMedicinesFromPrescription = async(imageBuffer,mimeType) =>{
  try{
    const ai = getAIClient();
    const base64Image = imageBuffer.toString("base64");

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",
            contents: [
                {
                    inlineData: {
                        mimeType,
                        data: base64Image
                    }
                },
                "Extract all medicine names from this prescription."
            ],
            config: {
                systemInstruction: PRESCRIPTION_OCR_PROMPT,
                responseMimeType: "application/json"
            }
    });

    const parsed = JSON.parse(response.text);
    return Array.isArray(parsed)?parsed:[];
  }
  catch(error){
    console.error("Gemini prescription OCR error:",error.message);
    throw error;  
  }
};




// @desc Match natural-language symptoms against known diseases in DB using Gemini
export const analyzeSymptomsWithAI = async (symptomText, knownDiseaseNames) => {
    try {
        const ai = getAIClient();

        const systemInstruction = `You are a cautious medical triage assistant. Given a patient's symptoms and a list of known diseases [${knownDiseaseNames.join(", ")}], return ONLY a JSON object: { "matched_diseases": [string], "advice": string, "see_doctor_if": string }. Only include names in matched_diseases that appear in the known diseases list. Keep advice brief and safe.`;

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: `Patient symptoms: "${symptomText}"`,
            config: {
                systemInstruction,
                responseMimeType: "application/json"
            }
        });

        return JSON.parse(response.text);
    } catch (error) {
        console.error("Gemini symptom analysis error:", error.message);
        throw error;
    }
};

// @desc Agent helper: infer generic name & category for an unmatched medicine brand
export const suggestMedicineEnrichment = async (detected) => {
    try {
        const ai = getAIClient();
        const systemInstruction = `You are a pharmaceutical catalog assistant. Given a medicine packaging extraction (name, manufacturer, dosage), identify its standard generic drug name and category. Return ONLY a JSON object: { "suggested_generic_name": string|null, "category": "Antibiotic"|"Painkiller"|"Antacid"|"Antidiabetic"|"Antihypertensive"|"Antihistamine"|"Vitamin"|"Supplement"|"Other", "dosage_form": "Tablet"|"Capsule"|"Syrup"|"Injection"|"Cream"|"Drops"|"Inhaler"|"Suppository"|"Other", "confidence": number (0-100), "reason": string }.`;

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: `Detected packaging: ${JSON.stringify(detected)}`,
            config: {
                systemInstruction,
                responseMimeType: "application/json"
            }
        });

        return JSON.parse(response.text);
    } catch (error) {
        console.error("Gemini medicine enrichment error:", error.message);
        return {
            suggested_generic_name: null,
            category: "Other",
            dosage_form: "Tablet",
            confidence: 0,
            reason: "AI enrichment unavailable"
        };
    }
};

// @desc Agent helper: classify OpenFDA drug interaction text with confidence score
export const classifyInteractionWithAI = async (drugA, drugB, interactionExcerpt) => {
    try {
        const ai = getAIClient();
        const systemInstruction = `You are a clinical pharmacology assistant. Classify the drug interaction severity between two medicines based ONLY on the provided OpenFDA excerpt. Return ONLY a JSON object: { "severity": "minor"|"moderate"|"major", "confidence": number (0-100), "reason": string }. Be conservative: if uncertain between minor and moderate, choose moderate.`;

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: `Drugs: ${drugA} + ${drugB}\nOpenFDA Excerpt: "${interactionExcerpt}"`,
            config: {
                systemInstruction,
                responseMimeType: "application/json"
            }
        });

        return JSON.parse(response.text);
    } catch (error) {
        console.error("Gemini interaction classification error:", error.message);
        return {
            severity: "moderate",
            confidence: 0,
            reason: "AI classification failed; defaulted conservatively to moderate for review"
        };
    }
};

// @desc Agent helper: generate an advisory reorder summary for a pharmacist
export const generateReorderAdvisory = async (pharmacyName, urgentRestock, newOpportunities, expiringSoon) => {
    try {
        const ai = getAIClient();
        const systemInstruction = `You are a pharmacy inventory advisor. Summarize what the pharmacist should consider reordering or discounting based ONLY on the provided data. Return ONLY a JSON object: { "headline": string, "recommendations": [string] }. Keep it concise (max 4 bullet points). Remember: you are advisory only, never place orders.`;

        const payload = {
            pharmacy: pharmacyName,
            urgent_restock: urgentRestock.slice(0, 5),
            high_demand_not_stocked: newOpportunities.slice(0, 5),
            expiring_within_60_days: expiringSoon.slice(0, 5)
        };

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: JSON.stringify(payload),
            config: {
                systemInstruction,
                responseMimeType: "application/json"
            }
        });

        return JSON.parse(response.text);
    } catch (error) {
        console.error("Gemini reorder advisory error:", error.message);
        return {
            headline: `${urgentRestock.length} low-stock items and ${newOpportunities.length} high-demand opportunities found.`,
            recommendations: [
                urgentRestock.length > 0 ? `Prioritize restocking ${urgentRestock[0].name} (${urgentRestock[0].quantity_in_stock} left).` : "No urgent low-stock items.",
                newOpportunities.length > 0 ? `Consider stocking ${newOpportunities[0].name} (${newOpportunities[0].search_count} local searches).` : "All top searched items are stocked."
            ]
        };
    }
};






const LANG_NAMES = {
    en: "English",
    hi: "Hindi (हिन्दी)",
    gu: "Gujarati (ગુજરાતી)",
    mr: "Marathi (मराठी)",
    ta: "Tamil (தமிழ்)",
    bn: "Bengali (বাংলা)"
};

// @desc Convert technical OpenFDA medicine info into plain, patient-friendly text in the requested language
export const explainMedicineSimplyWithAI = async (medicine, clinicalInfo, lang = "en") => {
    try {
        const ai = getAIClient();
        const targetLang = LANG_NAMES[lang] || "English";
        const systemInstruction = `You are a helpful pharmacist explaining medicine info to a patient in simple, everyday ${targetLang}. Keep the JSON keys in English, and write all string values in simple ${targetLang}. Return ONLY a JSON object: { "what_it_treats": string, "how_to_take": string, "side_effects": { "common": [string], "serious": [string], "rare": [string] }, "food_warnings": [string], "pregnancy_safety": string, "storage_tip": string }. Keep sentences short and clear.`;

        const response = await ai.models.generateContent({
            model: "gemini-3.5-flash-lite",
            contents: JSON.stringify({ medicine, clinical_info: clinicalInfo }),
            config: {
                systemInstruction,
                responseMimeType: "application/json"
            }
        });

        return JSON.parse(response.text);
    } catch (error) {
        console.error("Gemini explain medicine error:", error.message);
        throw error;
    }
};
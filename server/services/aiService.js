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
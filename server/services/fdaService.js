import DrugInteraction from "../models/drugInteractionModel.js";
import { classifyInteractionWithAI } from "./aiService.js";

const INTERACTION_DISCLAIMER =
    "Informational only (sourced from OpenFDA). Always consult a qualified doctor or pharmacist.";

// @desc Fetches detailed medicine information from OpenFDA drug label API
// @parem {string} medicineName - the generic name of the medicine 

// Indian name -> US FDA name synonym map (same as openFdaService)

const synonymMap = {
    "paracetamol": "acetaminophen",
    "paracip": "acetaminophen",
    "dolo": "acetaminophen",
    "crocin": "acetaminophen",
    "adrenaline": "epinephrine",
    "lignocaine": "lidocaine",
    "frusemide": "furosemide",
    "salbutamol": "albuterol"
}

export const fetchMedicineInfo = async (medicineName) => {
    try {
        // Translate Indian name to US FDA name if needed
        const fdaName = synonymMap[medicineName.toLowerCase()] || medicineName;

        // Build URL - limit=1 because we want ONE specific medicine detail
        const searchParam = `openfda.generic_name:"${fdaName}" openfda.brand_name:"${fdaName}"`;
        const url = `https://api.fda.gov/drug/label.json?search=${encodeURIComponent(searchParam)}&limit=1`;

        const response = await fetch(url);

        // No results found for this medicine in OpenFDA
        if (!response.ok) {
            return null;
        }

        const data = await response.json();

        // If results array is empty
        if (!data.results || data.results.length === 0) {
            return null;
        }

        // Pick the first (and only) result
        const item = data.results[0];

        // Extract ONLY the 6 specific fields
        return {
            purpose: item.purpose?.[0] || null,
            dosage: item.dosage_and_administration?.[0] || null,
            warnings: item.warnings?.[0] || null,
            drug_interactions: item.drug_interactions?.[0] || null,
            pregnancy_or_breastfeeding: {
                pregnancy_caution: item.pregnancy?.[0] || null,
                nursing_caution: item.nursing_mothers?.[0] || null
            },
            storage_and_handling: item.storage_and_handling?.[0] || null,
        };
    }
    catch (error) {
        console.error("FDA detail fetch error:", error.message);
        return null;   // return null on error, controller will handle it 

    }
}



// Translate Indian Medicines name to US FDA name
const toFdaName = (name) => synonymMap[name.trim().toLowerCase()] || name.trim();

// Classify interaction severity from OpenFDA text
const classifySeverity = (text)=>{
    const lower = text.toLowerCase();

    const majorKeywords = [
        "contraindicated", "do not use", "avoid concomitant", "avoid use",
        "life-threatening", "fatal", "severe", "hemorrhage", "bleeding",
        "toxicity", "serotonin syndrome", "anaphylaxis"
    ];

    // Check if at least one keyword from majorKeywords appears in the text.
    if(majorKeywords.some((kw)=>lower.includes(kw))){
        return "major";
    }


    const moderateKeywords = [
        "caution", "monitor", "adjust", "dose", "concomitant",
        "concurrent", "increase", "decrease", "reduce", "risk"
    ];

    if(moderateKeywords.some((kw)=> lower.includes(kw))){
        return "moderate";
    }

    return null;
};


// Pull only the sentences mentioning the other drug (avoids huge wall of text)
const extractRelevantExcerpt = (fullText,targetTerms) =>{
    const sentences = fullText.split(/(?<=[.!?])\s+/)
    const matching = sentences.filter((sentence) => {
        const lower = sentence.toLowerCase();
        return targetTerms.some((term)=>
            lower.includes(term.toLowerCase()));
    });

    const excerpt = (matching.length>0? matching.slice(0,3).join(" "):fullText).trim();
    return excerpt.length>500?`${excerpt.slice(0,497)}...`:excerpt;
};



// Query OpenFDA where primaryDrug's label mentions secondaryDrug in drug_interations
const queryLabelInteraction = async(primaryDrug,secondaryDrug) =>{
   const fdaPrimary = toFdaName(primaryDrug);
   const fdaSecondary = toFdaName(secondaryDrug);

   const searchParam = `(openfda.generic_name:"${fdaPrimary}" OR openfda.brand_name:"${fdaPrimary}") AND drug_interactions:"${fdaSecondary}"`;
    const url = `https://api.fda.gov/drug/label.json?search=${encodeURIComponent(searchParam)}&limit=1`;

    const response = await fetch(url);
    if(!response.ok) return null;

    const data = await response.json();
    const rawInteraction = data.results?.[0]?.drug_interactions?.[0];
    if(!rawInteraction) return null;

    const description = extractRelevantExcerpt(rawInteraction,[secondaryDrug,fdaSecondary]);
    return {
        severity:classifySeverity(description),
        description
    };
};


// Checks OpenFDA drug interaction labels for a pair of medicines (with DB cache + AI fallback)
export const checkPairInteraction = async(drugA,drugB) =>{
    try{
        const [normA, normB] = [drugA.trim().toLowerCase(), drugB.trim().toLowerCase()].sort();

        // 1. Check verified/cached DrugInteraction collection first
        const cached = await DrugInteraction.findOne({ drug_a: normA, drug_b: normB });
        if (cached) {
            return {
                pair: [drugA, drugB],
                severity: cached.severity,
                description: cached.description,
                verified_by: cached.verified_by,
                needs_review: cached.needs_review,
                source: cached.source,
                disclaimer: INTERACTION_DISCLAIMER
            };
        }

        // 2. Query OpenFDA (A->B first, then B->A)
        const match =
            (await queryLabelInteraction(drugA, drugB)) ||
            (await queryLabelInteraction(drugB, drugA));

        if (!match) {
            return null;
        }

        // 3. Fast keyword match (major/moderate)
        if (match.severity) {
            return {
                pair: [drugA, drugB],
                severity: match.severity,
                description: match.description,
                verified_by: "keyword",
                needs_review: false,
                source: "OpenFDA",
                disclaimer: INTERACTION_DISCLAIMER
            };
        }

        // 4. Unmatched by keywords -> Gemini AI classification with strict safety rule:
        //    Only auto-cache major/moderate with confidence >= 80; minor or <80 requires admin review.
        const aiRes = await classifyInteractionWithAI(drugA, drugB, match.description);
        const severity = ["minor", "moderate", "major"].includes(aiRes.severity) ? aiRes.severity : "moderate";
        const confidence = Number.isFinite(Number(aiRes.confidence)) ? Number(aiRes.confidence) : 0;
        const needsReview = severity === "minor" || confidence < 80;

        await DrugInteraction.findOneAndUpdate(
            { drug_a: normA, drug_b: normB },
            {
                $setOnInsert: {
                    drug_a: normA,
                    drug_b: normB,
                    severity,
                    description: match.description,
                    ai_confidence: confidence,
                    ai_reason: aiRes.reason || null,
                    verified_by: "ai",
                    needs_review: needsReview,
                    source: "OpenFDA"
                }
            },
            { upsert: true }
        );

        return {
            pair: [drugA, drugB],
            severity,
            description: match.description,
            verified_by: "ai",
            ai_confidence: confidence,
            needs_review: needsReview,
            source: "OpenFDA",
            disclaimer: INTERACTION_DISCLAIMER
        };
    }
    catch(error){
        console.error(`FDA interaction check error (${drugA} + ${drugB}):`,error.message);
        return null;
    }
}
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

    return "minor";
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


// Checks OpenFDA drug interaction labels for a pair of medicines
export const checkPairInteraction = async(drugA,drugB) =>{
    try{
        // A->B first, then B->A if A's label didn't list it
        const forward = await queryLabelInteraction(drugA,drugB);
        if(forward){
            return {pair:[drugA,drugB],...forward,source:"OpenFDA"};
        }

        const reverse = await queryLabelInteraction(drugB,drugA);
        if(reverse){
            return {pair:[drugA,drugB],...reverse,source:"OpenFDA"};
        }

        return null;
    }
    catch(error){
        console.error(`FDA interaction check error (${drugA} + ${drugB}):`,error.message);
        return null;
    }
}
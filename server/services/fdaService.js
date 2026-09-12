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



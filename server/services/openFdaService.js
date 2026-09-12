// Service is a helper file that handles one specific external job - in this case, talking to the OpenFDA API. We put it in a separate file so:
//   The controller stays clean (no messy API code in it)
// If OpenFDA changes their URL tommorrow, you only fix it in ONE place
// It's reusable - any other controller can call it too


// @desc Fetches medicine details from the OpenFDA drug label API
// @param {string} query - the medicine name to search for

export const fetchFromOpenFDA = async (query) => {
    try {


        // Indian name -> US FDA name synonym map
        // Because OpenFDA uses US names (e.g. acetaminophen, not paracetamol)
        const synonymMap = {
            "paracetamol": "acetaminophen",
            "paracip": "acetaminophen",
            "dolo": "acetaminophen",
            "crocin": "acetaminophen",
            "sumo": "paracetamol",
            "adrenaline": "epinephrine",
            "lignocaine": "lidocaine",
            "frusemide": "furosemide",
            "salbutamol": "albuterol"
        }

        // Use the US synonym if it exists, otherwise use original query
        const fdaQuery = synonymMap[query.toLowerCase()] || query;

        // Step A: Build the OpenFDA API URL
        // We search in both brand_name AND generic_name using OR operator (+)
        const searchParam = `openfda.brand_name:"${fdaQuery}" openfda.generic_name:"${fdaQuery}"`;
        const url = `https://api.fda.gov/drug/label.json?search=${encodeURIComponent(searchParam)}&limit=5`;

        // Step B: Call the OpenFDA API using build-in fetch
        const response = await fetch(url);

        // Step C: If no results found (404), return empty array gracefully
        if (!response.ok) {
            return [];
        }

        // Step D: Parse the JSON response
        const data = await response.json();

        const results = data.results.map((item) => ({

            // --- Matches Medicine Model fields directly ---
            brand_name: item.openfda?.brand_name?.[0] || null,
            generic_name: item.openfda?.generic_name?.[0] || null,
            manufacturer: item.openfda?.manufacturer_name?.[0] || null,

            // dosage_form: OpenFDA has route (oral, topical) — closest match
            dosage_form: item.openfda?.route?.[0] || null,

            // side_effects: model expects array — split the long string into array
            side_effects: item.adverse_reactions
                ? item.adverse_reactions[0].split(",").map(s => s.trim())
                : [],

            // contraindications: model expects array
            contraindications: item.contraindications
                ? item.contraindications[0].split(",").map(s => s.trim())
                : [],

            // usage_instructions: maps to indications_and_usage (ROOT level, not inside openfda)
            usage_instructions: item.indications_and_usage?.[0] || null,

            // --- Extra info from OpenFDA (not in model but useful) ---
            warnings: item.warnings?.[0] || null,
            dosage: item.dosage_and_administration?.[0] || null,
            product_type: item.openfda?.product_type?.[0] || null,

        }));


        return results;
    }

    catch (error) {
        console.error("OpenFDA API error: ", error.message);
        return [];   // return empty array on error, don't crash the app
    }
}
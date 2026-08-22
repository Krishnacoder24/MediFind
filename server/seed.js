import mongoose from "mongoose";
import dotenv from "dotenv";

import Pharmacy from "./models/pharmacyModel.js";
import Medicine from "./models/medicineModel.js";
import Disease from "./models/diseaseModel.js";
import Inventory from "./models/inventoryModel.js";
import MedicineDisease from "./models/medicineDiseaseModel.js";

dotenv.config();

// ─────────────────────────────────────────────
// 1. CONNECT TO MONGODB
// ─────────────────────────────────────────────
await mongoose.connect(process.env.MONGO_URI);
console.log("✅ MongoDB connected");


// ─────────────────────────────────────────────
// 2. CLEAR OLD SEED DATA
// ─────────────────────────────────────────────
await Pharmacy.deleteMany({});
await Medicine.deleteMany({});
await Disease.deleteMany({});
await Inventory.deleteMany({});
await MedicineDisease.deleteMany({});
console.log("🗑️  Cleared old data");


// ─────────────────────────────────────────────
// 3. SEED PHARMACIES — 10 Ahmedabad locations
// ─────────────────────────────────────────────
const pharmacyData = [
    {
        name: "Apollo Pharmacy — CG Road",
        owner_name: "Rakesh Patel",
        license_no: "GUJ-PH-2024-0011",
        email: "cgroad@apollopharmacy.in",
        phone_number: ["9876543210"],
        address: "12, Swastik Society, CG Road",
        city: "Ahmedabad",
        pincode: "380009",
        latitude: 23.0225,
        longitude: 72.5714,
        opening_time: "08:00",
        closing_time: "22:00",
        hours_type: "Fixed"
    },
    {
        name: "MedPlus — Navrangpura",
        owner_name: "Hiren Shah",
        license_no: "GUJ-PH-2024-0022",
        email: "navrangpura@medplus.in",
        phone_number: ["9876501234"],
        address: "45, Navrangpura Cross Road",
        city: "Ahmedabad",
        pincode: "380009",
        latitude: 23.0333,
        longitude: 72.5571,
        opening_time: "09:00",
        closing_time: "21:00",
        hours_type: "Fixed"
    },
    {
        name: "Wellness Forever — Satellite",
        owner_name: "Minal Desai",
        license_no: "GUJ-PH-2024-0033",
        email: "satellite@wellnessforever.in",
        phone_number: ["9898989898"],
        address: "Shop 7, Iscon Mall Road, Satellite",
        city: "Ahmedabad",
        pincode: "380015",
        latitude: 23.0151,
        longitude: 72.5096,
        opening_time: "09:00",
        closing_time: "22:00",
        hours_type: "Fixed"
    },
    {
        name: "Jan Aushadhi — Maninagar",
        owner_name: "Suresh Thakkar",
        license_no: "GUJ-PH-2024-0044",
        email: "maninagar@janaushadhi.gov.in",
        phone_number: ["9737373737"],
        address: "Near Maninagar Railway Station",
        city: "Ahmedabad",
        pincode: "380008",
        latitude: 22.9987,
        longitude: 72.6073,
        opening_time: "08:00",
        closing_time: "20:00",
        hours_type: "Fixed"
    },
    {
        name: "Sanjivani Medical — Bopal",
        owner_name: "Priya Mehta",
        license_no: "GUJ-PH-2024-0055",
        email: "bopal@sanjivanimedical.in",
        phone_number: ["9925252525"],
        address: "Plot 3, Bopal Crossroads",
        city: "Ahmedabad",
        pincode: "380058",
        latitude: 23.0344,
        longitude: 72.4705,
        opening_time: "09:00",
        closing_time: "21:30",
        hours_type: "Fixed"
    },
    {
        name: "Lifeline Pharmacy — Prahlad Nagar",
        owner_name: "Vijay Joshi",
        license_no: "GUJ-PH-2024-0066",
        email: "prahladnagar@lifeline.in",
        phone_number: ["9898001122"],
        address: "B-12, Prahlad Nagar Garden Road",
        city: "Ahmedabad",
        pincode: "380015",
        latitude: 23.0098,
        longitude: 72.5071,
        opening_time: "00:00",
        closing_time: "00:00",
        hours_type: "24/7"
    },
    {
        name: "Healthway — Vastrapur",
        owner_name: "Neha Kapoor",
        license_no: "GUJ-PH-2024-0077",
        email: "vastrapur@healthway.in",
        phone_number: ["9033333333"],
        address: "Near Vastrapur Lake, Opp. IIM-A",
        city: "Ahmedabad",
        pincode: "380054",
        latitude: 23.0445,
        longitude: 72.5252,
        opening_time: "08:30",
        closing_time: "22:30",
        hours_type: "Fixed"
    },
    {
        name: "CityCare Medical — Gurukul",
        owner_name: "Dinesh Rao",
        license_no: "GUJ-PH-2024-0088",
        email: "gurukul@citycare.in",
        phone_number: ["9727272727"],
        address: "10, Gurukul Road, Near Drive-In",
        city: "Ahmedabad",
        pincode: "380052",
        latitude: 23.0578,
        longitude: 72.5438,
        opening_time: "09:00",
        closing_time: "21:00",
        hours_type: "Fixed"
    },
    {
        name: "RxPoint — Vastral",
        owner_name: "Kamlesh Solanki",
        license_no: "GUJ-PH-2024-0099",
        email: "vastral@rxpoint.in",
        phone_number: ["9601010101"],
        address: "Shop 22, Vastral BRTS Road",
        city: "Ahmedabad",
        pincode: "382418",
        latitude: 22.9961,
        longitude: 72.6436,
        opening_time: "08:00",
        closing_time: "21:00",
        hours_type: "Fixed"
    },
    {
        name: "CureAll Pharmacy — Chandkheda",
        owner_name: "Bhavna Trivedi",
        license_no: "GUJ-PH-2024-0110",
        email: "chandkheda@cureall.in",
        phone_number: ["9824242424"],
        address: "Near Chandkheda Gam Bus Stop",
        city: "Ahmedabad",
        pincode: "382424",
        latitude: 23.1095,
        longitude: 72.5875,
        opening_time: "09:00",
        closing_time: "21:00",
        hours_type: "Fixed"
    }
];

const pharmacies = await Pharmacy.insertMany(pharmacyData);
console.log(`💊 Inserted ${pharmacies.length} pharmacies`);


// ─────────────────────────────────────────────
// 4. SEED MEDICINES — 30 common medicines
// ─────────────────────────────────────────────
const medicineData = [
    { name: "Paracetamol", generic_name: "Acetaminophen", brand_name: "Crocin", manufacturer: "GSK", category: "Painkiller", description: "Used to treat fever and mild to moderate pain.", dosage_form: "Tablet", strength: "500mg", side_effects: ["Nausea", "Liver damage (overdose)"], usage_instructions: "Take 1 tablet every 6 hours as needed.", prescription_required: false },
    { name: "Amoxicillin", generic_name: "Amoxicillin", brand_name: "Mox", manufacturer: "Cipla", category: "Antibiotic", description: "Broad-spectrum antibiotic for bacterial infections.", dosage_form: "Capsule", strength: "500mg", side_effects: ["Diarrhea", "Rash", "Nausea"], usage_instructions: "Take 1 capsule every 8 hours with or without food.", prescription_required: true },
    { name: "Metformin", generic_name: "Metformin HCl", brand_name: "Glycomet", manufacturer: "USV", category: "Antidiabetic", description: "First-line medication for Type 2 diabetes.", dosage_form: "Tablet", strength: "500mg", side_effects: ["Nausea", "Stomach upset", "Diarrhea"], usage_instructions: "Take with meals twice daily.", prescription_required: true },
    { name: "Atorvastatin", generic_name: "Atorvastatin Calcium", brand_name: "Lipitor", manufacturer: "Pfizer", category: "Other", description: "Lowers bad cholesterol and triglycerides.", dosage_form: "Tablet", strength: "10mg", side_effects: ["Muscle pain", "Liver issues"], usage_instructions: "Take once daily, preferably at bedtime.", prescription_required: true },
    { name: "Omeprazole", generic_name: "Omeprazole", brand_name: "Prilosec", manufacturer: "AstraZeneca", category: "Antacid", description: "Reduces stomach acid to treat GERD and ulcers.", dosage_form: "Capsule", strength: "20mg", side_effects: ["Headache", "Diarrhea", "Abdominal pain"], usage_instructions: "Take 30 minutes before a meal.", prescription_required: false },
    { name: "Azithromycin", generic_name: "Azithromycin", brand_name: "Zithromax", manufacturer: "Sun Pharma", category: "Antibiotic", description: "Treats respiratory, skin and ear infections.", dosage_form: "Tablet", strength: "500mg", side_effects: ["Nausea", "Vomiting", "Diarrhea"], usage_instructions: "Take once daily for 3–5 days.", prescription_required: true },
    { name: "Cetirizine", generic_name: "Cetirizine HCl", brand_name: "Zyrtec", manufacturer: "UCB", category: "Antihistamine", description: "Antihistamine for allergies and hay fever.", dosage_form: "Tablet", strength: "10mg", side_effects: ["Drowsiness", "Dry mouth"], usage_instructions: "Take one tablet daily.", prescription_required: false },
    { name: "Pantoprazole", generic_name: "Pantoprazole Sodium", brand_name: "Pantop", manufacturer: "Wyeth", category: "Antacid", description: "Proton pump inhibitor to treat acidity and ulcers.", dosage_form: "Tablet", strength: "40mg", side_effects: ["Headache", "Flatulence"], usage_instructions: "Take before breakfast on an empty stomach.", prescription_required: false },
    { name: "Amlodipine", generic_name: "Amlodipine Besylate", brand_name: "Norvasc", manufacturer: "Pfizer", category: "Antihypertensive", description: "Calcium channel blocker for hypertension and angina.", dosage_form: "Tablet", strength: "5mg", side_effects: ["Swelling in ankles", "Flushing", "Fatigue"], usage_instructions: "Take once daily at the same time each day.", prescription_required: true },
    { name: "Ibuprofen", generic_name: "Ibuprofen", brand_name: "Brufen", manufacturer: "Abbott", category: "Painkiller", description: "NSAID for pain, fever and inflammation.", dosage_form: "Tablet", strength: "400mg", side_effects: ["Stomach upset", "Nausea", "Dizziness"], usage_instructions: "Take with food every 6–8 hours.", prescription_required: false },
    { name: "Levothyroxine", generic_name: "Levothyroxine Sodium", brand_name: "Thyronorm", manufacturer: "Abbott", category: "Other", description: "Synthetic thyroid hormone for hypothyroidism.", dosage_form: "Tablet", strength: "50mcg", side_effects: ["Palpitations", "Weight loss", "Insomnia"], usage_instructions: "Take on an empty stomach 30 min before breakfast.", prescription_required: true },
    { name: "Montelukast", generic_name: "Montelukast Sodium", brand_name: "Singulair", manufacturer: "MSD", category: "Other", description: "Leukotriene receptor antagonist for asthma and allergies.", dosage_form: "Tablet", strength: "10mg", side_effects: ["Headache", "Mood changes"], usage_instructions: "Take once daily in the evening.", prescription_required: true },
    { name: "Salbutamol", generic_name: "Salbutamol Sulphate", brand_name: "Ventolin", manufacturer: "GSK", category: "Other", description: "Bronchodilator for asthma and COPD relief.", dosage_form: "Inhaler", strength: "100mcg/dose", side_effects: ["Tremor", "Palpitations", "Headache"], usage_instructions: "Inhale 1–2 puffs as needed.", prescription_required: true },
    { name: "Losartan", generic_name: "Losartan Potassium", brand_name: "Cozaar", manufacturer: "MSD", category: "Antihypertensive", description: "ARB for hypertension and kidney protection in diabetics.", dosage_form: "Tablet", strength: "50mg", side_effects: ["Dizziness", "Hyperkalemia"], usage_instructions: "Take once or twice daily with or without food.", prescription_required: true },
    { name: "Glimepiride", generic_name: "Glimepiride", brand_name: "Amaryl", manufacturer: "Sanofi", category: "Antidiabetic", description: "Sulfonylurea to stimulate insulin production in Type 2 DM.", dosage_form: "Tablet", strength: "2mg", side_effects: ["Hypoglycemia", "Weight gain"], usage_instructions: "Take once daily before breakfast.", prescription_required: true },
    { name: "Doxycycline", generic_name: "Doxycycline Hyclate", brand_name: "Vibramycin", manufacturer: "Pfizer", category: "Antibiotic", description: "Tetracycline antibiotic for bacterial infections and malaria.", dosage_form: "Capsule", strength: "100mg", side_effects: ["Photosensitivity", "Nausea"], usage_instructions: "Take with plenty of water; avoid lying down for 30 min.", prescription_required: true },
    { name: "Ranitidine", generic_name: "Ranitidine HCl", brand_name: "Zantac", manufacturer: "GSK", category: "Antacid", description: "H2 blocker that reduces stomach acid production.", dosage_form: "Tablet", strength: "150mg", side_effects: ["Headache", "Constipation"], usage_instructions: "Take twice daily before meals.", prescription_required: false },
    { name: "Metoprolol", generic_name: "Metoprolol Succinate", brand_name: "Betaloc", manufacturer: "AstraZeneca", category: "Antihypertensive", description: "Beta-blocker for hypertension and heart failure.", dosage_form: "Tablet", strength: "25mg", side_effects: ["Fatigue", "Cold hands", "Slow heart rate"], usage_instructions: "Take once daily with or without food.", prescription_required: true },
    { name: "Folic Acid", generic_name: "Folic Acid", brand_name: "Folvite", manufacturer: "Pfizer", category: "Vitamin", description: "B-vitamin for neural tube defect prevention and anaemia.", dosage_form: "Tablet", strength: "5mg", side_effects: ["Rarely causes side effects"], usage_instructions: "Take once daily.", prescription_required: false },
    { name: "Vitamin D3", generic_name: "Cholecalciferol", brand_name: "D-Rise", manufacturer: "USV", category: "Vitamin", description: "Supplement to treat and prevent Vitamin D deficiency.", dosage_form: "Capsule", strength: "60000IU", side_effects: ["Nausea (overdose)", "Weakness"], usage_instructions: "Take once weekly or as directed by doctor.", prescription_required: false },
    { name: "Ciprofloxacin", generic_name: "Ciprofloxacin HCl", brand_name: "Ciplox", manufacturer: "Cipla", category: "Antibiotic", description: "Fluoroquinolone for urinary, GI and respiratory infections.", dosage_form: "Tablet", strength: "500mg", side_effects: ["Tendon pain", "Nausea", "Diarrhea"], usage_instructions: "Take every 12 hours with plenty of water.", prescription_required: true },
    { name: "Aspirin", generic_name: "Acetylsalicylic Acid", brand_name: "Ecosprin", manufacturer: "USV", category: "Painkiller", description: "Antiplatelet and anti-inflammatory for heart attack prevention.", dosage_form: "Tablet", strength: "75mg", side_effects: ["GI bleeding", "Stomach upset"], usage_instructions: "Take once daily after food.", prescription_required: false },
    { name: "Domperidone", generic_name: "Domperidone", brand_name: "Motilium", manufacturer: "Janssen", category: "Other", description: "Antiemetic for nausea and vomiting.", dosage_form: "Tablet", strength: "10mg", side_effects: ["Dry mouth", "Headache"], usage_instructions: "Take 30 minutes before meals.", prescription_required: false },
    { name: "Levocetirizine", generic_name: "Levocetirizine HCl", brand_name: "Xyzal", manufacturer: "UCB", category: "Antihistamine", description: "Second-generation antihistamine for allergic rhinitis.", dosage_form: "Tablet", strength: "5mg", side_effects: ["Drowsiness", "Dry mouth"], usage_instructions: "Take once daily in the evening.", prescription_required: false },
    { name: "Prednisolone", generic_name: "Prednisolone", brand_name: "Omnacortil", manufacturer: "Macleods", category: "Other", description: "Corticosteroid for inflammation, asthma and autoimmune diseases.", dosage_form: "Tablet", strength: "5mg", side_effects: ["Weight gain", "High blood sugar", "Mood changes"], usage_instructions: "Take with food; do not stop abruptly.", prescription_required: true },
    { name: "Clopidogrel", generic_name: "Clopidogrel Bisulphate", brand_name: "Plavix", manufacturer: "Sanofi", category: "Other", description: "Antiplatelet agent to prevent blood clots.", dosage_form: "Tablet", strength: "75mg", side_effects: ["Bleeding", "Bruising"], usage_instructions: "Take once daily with or without food.", prescription_required: true },
    { name: "Hydroxychloroquine", generic_name: "Hydroxychloroquine Sulphate", brand_name: "HCQ", manufacturer: "Ipca", category: "Other", description: "Antimalarial drug also used for rheumatoid arthritis and lupus.", dosage_form: "Tablet", strength: "200mg", side_effects: ["Nausea", "Eye toxicity (long-term)"], usage_instructions: "Take with food or milk.", prescription_required: true },
    { name: "Calcium Carbonate", generic_name: "Calcium Carbonate", brand_name: "Shelcal", manufacturer: "Elder", category: "Supplement", description: "Calcium supplement for bone health and osteoporosis prevention.", dosage_form: "Tablet", strength: "500mg", side_effects: ["Constipation", "Bloating"], usage_instructions: "Take with meals for better absorption.", prescription_required: false },
    { name: "Diclofenac", generic_name: "Diclofenac Sodium", brand_name: "Voveran", manufacturer: "Novartis", category: "Painkiller", description: "NSAID for joint pain, arthritis and muscle pain.", dosage_form: "Tablet", strength: "50mg", side_effects: ["Stomach upset", "Liver toxicity (rare)"], usage_instructions: "Take with food twice daily.", prescription_required: false },
    { name: "Insulin Glargine", generic_name: "Insulin Glargine", brand_name: "Lantus", manufacturer: "Sanofi", category: "Antidiabetic", description: "Long-acting basal insulin for Type 1 and Type 2 diabetes.", dosage_form: "Injection", strength: "100IU/mL", side_effects: ["Hypoglycemia", "Injection site reaction"], usage_instructions: "Inject subcutaneously once daily at the same time.", prescription_required: true }
];

const medicines = await Medicine.insertMany(medicineData);
console.log(`💊 Inserted ${medicines.length} medicines`);


// ─────────────────────────────────────────────
// 5. SEED DISEASES — 10 common diseases
// ─────────────────────────────────────────────
const diseaseData = [
    { name: "Diabetes", description: "Chronic condition affecting blood sugar regulation.", category: "Chronic", symptoms: ["Frequent urination", "Excessive thirst", "Fatigue", "Blurred vision", "Slow wound healing"] },
    { name: "Hypertension", description: "Persistently elevated blood pressure in the arteries.", category: "Chronic", symptoms: ["Headache", "Dizziness", "Chest pain", "Shortness of breath", "Nosebleed"] },
    { name: "Asthma", description: "Chronic inflammatory disease of the airways.", category: "Chronic", symptoms: ["Wheezing", "Shortness of breath", "Chest tightness", "Coughing at night"] },
    { name: "Fever", description: "Temporary rise in body temperature as immune response.", category: "Acute", symptoms: ["High temperature", "Shivering", "Sweating", "Headache", "Muscle aches"] },
    { name: "Cold", description: "Viral infection affecting nose and throat.", category: "Infectious", symptoms: ["Runny nose", "Sneezing", "Sore throat", "Congestion", "Mild fever"] },
    { name: "Bacterial Infection", description: "Infection caused by pathogenic bacteria.", category: "Infectious", symptoms: ["Fever", "Fatigue", "Swelling", "Redness", "Pain at infection site"] },
    { name: "Thyroid Disorder", description: "Abnormal thyroid hormone production — hypo or hyper thyroid.", category: "Chronic", symptoms: ["Fatigue", "Weight changes", "Cold/heat sensitivity", "Hair loss", "Mood swings"] },
    { name: "Acidity", description: "Excess production of acid in the stomach.", category: "Lifestyle", symptoms: ["Heartburn", "Bloating", "Belching", "Nausea", "Sour taste"] },
    { name: "Allergy", description: "Immune system reaction to foreign substances.", category: "Chronic", symptoms: ["Sneezing", "Itchy eyes", "Skin rash", "Runny nose", "Swelling"] },
    { name: "High Cholesterol", description: "Elevated levels of cholesterol in the bloodstream.", category: "Lifestyle", symptoms: ["Usually no symptoms", "Can lead to chest pain or heart attack if untreated"] }
];

const diseases = await Disease.insertMany(diseaseData);
console.log(`🦠 Inserted ${diseases.length} diseases`);

// Helper: find by name
const med = (name) => medicines.find(m => m.name === name)._id;
const dis = (name) => diseases.find(d => d.name === name)._id;


// ─────────────────────────────────────────────
// 6. SEED MEDICINE-DISEASE LINKS
// ─────────────────────────────────────────────
const medicineDiseaseData = [
    // Diabetes
    { medicine_id: med("Metformin"), disease_id: dis("Diabetes"), usage_type: "primary" },
    { medicine_id: med("Glimepiride"), disease_id: dis("Diabetes"), usage_type: "primary" },
    { medicine_id: med("Insulin Glargine"), disease_id: dis("Diabetes"), usage_type: "primary" },
    { medicine_id: med("Aspirin"), disease_id: dis("Diabetes"), usage_type: "secondary" },

    // Hypertension
    { medicine_id: med("Amlodipine"), disease_id: dis("Hypertension"), usage_type: "primary" },
    { medicine_id: med("Losartan"), disease_id: dis("Hypertension"), usage_type: "primary" },
    { medicine_id: med("Metoprolol"), disease_id: dis("Hypertension"), usage_type: "primary" },
    { medicine_id: med("Aspirin"), disease_id: dis("Hypertension"), usage_type: "secondary" },

    // Asthma
    { medicine_id: med("Salbutamol"), disease_id: dis("Asthma"), usage_type: "primary" },
    { medicine_id: med("Montelukast"), disease_id: dis("Asthma"), usage_type: "primary" },
    { medicine_id: med("Prednisolone"), disease_id: dis("Asthma"), usage_type: "secondary" },

    // Fever
    { medicine_id: med("Paracetamol"), disease_id: dis("Fever"), usage_type: "primary" },
    { medicine_id: med("Ibuprofen"), disease_id: dis("Fever"), usage_type: "primary" },

    // Cold
    { medicine_id: med("Cetirizine"), disease_id: dis("Cold"), usage_type: "primary" },
    { medicine_id: med("Paracetamol"), disease_id: dis("Cold"), usage_type: "secondary" },
    { medicine_id: med("Levocetirizine"), disease_id: dis("Cold"), usage_type: "secondary" },

    // Bacterial Infection
    { medicine_id: med("Amoxicillin"), disease_id: dis("Bacterial Infection"), usage_type: "primary" },
    { medicine_id: med("Azithromycin"), disease_id: dis("Bacterial Infection"), usage_type: "primary" },
    { medicine_id: med("Ciprofloxacin"), disease_id: dis("Bacterial Infection"), usage_type: "primary" },
    { medicine_id: med("Doxycycline"), disease_id: dis("Bacterial Infection"), usage_type: "secondary" },

    // Thyroid Disorder
    { medicine_id: med("Levothyroxine"), disease_id: dis("Thyroid Disorder"), usage_type: "primary" },

    // Acidity
    { medicine_id: med("Omeprazole"), disease_id: dis("Acidity"), usage_type: "primary" },
    { medicine_id: med("Pantoprazole"), disease_id: dis("Acidity"), usage_type: "primary" },
    { medicine_id: med("Ranitidine"), disease_id: dis("Acidity"), usage_type: "secondary" },
    { medicine_id: med("Domperidone"), disease_id: dis("Acidity"), usage_type: "secondary" },

    // Allergy
    { medicine_id: med("Cetirizine"), disease_id: dis("Allergy"), usage_type: "primary" },
    { medicine_id: med("Levocetirizine"), disease_id: dis("Allergy"), usage_type: "primary" },
    { medicine_id: med("Prednisolone"), disease_id: dis("Allergy"), usage_type: "secondary" },
    { medicine_id: med("Montelukast"), disease_id: dis("Allergy"), usage_type: "secondary" },

    // High Cholesterol
    { medicine_id: med("Atorvastatin"), disease_id: dis("High Cholesterol"), usage_type: "primary" },
    { medicine_id: med("Aspirin"), disease_id: dis("High Cholesterol"), usage_type: "preventive" },
    { medicine_id: med("Clopidogrel"), disease_id: dis("High Cholesterol"), usage_type: "preventive" },
];

await MedicineDisease.insertMany(medicineDiseaseData);
console.log(`🔗 Inserted ${medicineDiseaseData.length} medicine-disease links`);


// ─────────────────────────────────────────────
// 7. SEED INVENTORY — all pharmacies × all medicines
// ─────────────────────────────────────────────
const inventoryData = [];

// Prices per medicine (₹)
const prices = {
    "Paracetamol": 25, "Amoxicillin": 95, "Metformin": 45, "Atorvastatin": 120,
    "Omeprazole": 60, "Azithromycin": 150, "Cetirizine": 35, "Pantoprazole": 55,
    "Amlodipine": 80, "Ibuprofen": 30, "Levothyroxine": 70, "Montelukast": 110,
    "Salbutamol": 180, "Losartan": 90, "Glimepiride": 75, "Doxycycline": 130,
    "Ranitidine": 40, "Metoprolol": 65, "Folic Acid": 20, "Vitamin D3": 85,
    "Ciprofloxacin": 140, "Aspirin": 15, "Domperidone": 50, "Levocetirizine": 45,
    "Prednisolone": 55, "Clopidogrel": 200, "Hydroxychloroquine": 160,
    "Calcium Carbonate": 30, "Diclofenac": 40, "Insulin Glargine": 950
};

// Expiry dates — all at least 6 months from now
const futureDate = (monthsAhead) => {
    const d = new Date();
    d.setMonth(d.getMonth() + monthsAhead);
    return d;
};

for (const pharmacy of pharmacies) {
    for (const medicine of medicines) {
        const qty = Math.floor(Math.random() * 200);   // 0–199 units
        inventoryData.push({
            pharmacy_id: pharmacy._id,
            medicine_id: medicine._id,
            quantity_in_stock: qty,
            low_stock_threshold: 30,
            price: prices[medicine.name] || 50,
            is_available: qty > 0,
            expiry_date: futureDate(6 + Math.floor(Math.random() * 18)),  // 6–24 months ahead
            last_updated: new Date()
        });
    }
}

await Inventory.insertMany(inventoryData);
console.log(`📦 Inserted ${inventoryData.length} inventory records (${pharmacies.length} pharmacies × ${medicines.length} medicines)`);


// ─────────────────────────────────────────────
// 8. DONE
// ─────────────────────────────────────────────
console.log("\n🎉 Seed complete! Summary:");
console.log(`   🏥 Pharmacies  : ${pharmacies.length}`);
console.log(`   💊 Medicines   : ${medicines.length}`);
console.log(`   🦠 Diseases    : ${diseases.length}`);
console.log(`   🔗 Med-Disease : ${medicineDiseaseData.length} links`);
console.log(`   📦 Inventory   : ${inventoryData.length} records`);

await mongoose.disconnect();
process.exit(0);

import Medicine from "../models/medicineModel.js";
import Inventory from "../models/inventoryModel.js";
import { extractMedicinesFromPrescription } from "../services/aiService.js";
import { checkPairInteraction } from "../services/fdaService.js";


// @desc Scan a prescription image, extract medicine names, and check availabilty in parallel
// @route POST /api/prescriptions/scan
// @access

export const scanPrescription = async(req,res) =>{
  try{
    if(!req.file){
      return res.status(400).json({
        message:"Please upload a prescription image using the 'image' field"
      });
    }

    // 1. Extract medicine names from the prescription image via Gemini
    const extractedNames = await extractMedicinesFromPrescription(
      req.file.buffer,
      req.file.mimetype
    );

    if(extractedNames.length===0){
      return res.status(200).json({
        total_extracted:0,
        message:"No medicines found on prescription",
        results:[]
      });
    }

    // 2. Search Medicine + Inventory availabilty for all names IN PARALLEL
    const results = await Promise.all(
      extractedNames.map(async (medName)=>{
        const medicine = await Medicine.findOne({
          $or:[
            {name:{$regex:medName, $options:"i"}},
            {generic_name:{$regex:medName,$options:"i"}},
            {brand_name:{$regex:medName,$options:"i"}}
          ]
        });

        if(!medicine){
          return {
            requested_name:medName,
            found_in_db:false,
            availability_status:"not_in_database",
            available_pharmacies_count:0,
            pharmacies:[]
          };
        }


        // Find pharmacies that currently have this medicine in stock
        const inventoryRecords = await Inventory.find({
          medicine_id:medicine._id,
          is_available:true,
          quantity_in_stock:{$gt:0}
        }).populate("pharmacy_id","name address city phone_number hours_type");


        const pharmacies = inventoryRecords
          .filter((item)=> item.pharmacy_id)
          .map((item)=>({
              pharmacy_id: item.pharmacy_id._id,
              name: item.pharmacy_id.name,
              address: item.pharmacy_id.address,
              city: item.pharmacy_id.city,
              phone: item.pharmacy_id.phone_number,
              hours_type: item.pharmacy_id.hours_type,
              quantity_in_stock: item.quantity_in_stock,
              price: item.price
          }));

          return {
            requested_name:medName,
            found_in_db:true,
            medicine:{
                 _id: medicine._id,
                 name: medicine.name,
                generic_name: medicine.generic_name,
                 strength: medicine.strength
            },
            availability_status:pharmacies.length>0?"in_stock":"out_of_stock",
            available_pharmacies_count:pharmacies.length,
            pharmacies
          };
      })
    );

    res.status(200).json({
      total_extracted:extractedNames.length,
      results
    });
  }
  catch(error){
    console.error("scanPrescription error",error.message);
    res.status(500).json({message:"Server Error"});
    
  }
}

const calcDistKm = (lat1, lng1, lat2, lng2) => {
  const R = 6371;
  const toRad = (d) => (d * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * (2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
};

// @desc Agentic Prescription-to-Pickup Plan (Read + Plan Only, capped at 8 medicines)
// @route POST /api/prescriptions/plan?lat=23.02&lng=72.57&radius=10
// @access Public
export const planPrescriptionPickup = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Please upload a prescription image using the 'image' field" });
    }

    const lat = parseFloat(req.query.lat);
    const lng = parseFloat(req.query.lng);
    const hasCoords = Number.isFinite(lat) && Number.isFinite(lng);
    const radius = req.query.radius ? parseFloat(req.query.radius) : 15;

    // 1. OCR (capped at 8 medicines to keep latency fast)
    const rawNames = await extractMedicinesFromPrescription(req.file.buffer, req.file.mimetype);
    const extractedNames = rawNames.slice(0, 8);

    if (extractedNames.length === 0) {
      return res.status(200).json({
        total_extracted: 0,
        message: "No medicines found on prescription",
        interactions: [],
        pickup_plan: []
      });
    }

    // 2. Check interactions across pairs + DB availability in parallel
    const pairPromises = [];
    for (let i = 0; i < extractedNames.length; i++) {
      for (let j = i + 1; j < extractedNames.length; j++) {
        pairPromises.push(checkPairInteraction(extractedNames[i], extractedNames[j]));
      }
    }

    const [interactionResults, medicineLookups] = await Promise.all([
      Promise.all(pairPromises),
      Promise.all(
        extractedNames.map(async (medName) => {
          const med = await Medicine.findOne({
            $or: [
              { name: { $regex: medName, $options: "i" } },
              { generic_name: { $regex: medName, $options: "i" } },
              { brand_name: { $regex: medName, $options: "i" } }
            ]
          });
          if (!med) return { requested_name: medName, medicine: null, pharmacies: [] };

          const invs = await Inventory.find({
            medicine_id: med._id,
            is_available: true,
            quantity_in_stock: { $gt: 0 }
          }).populate("pharmacy_id", "name address city phone_number latitude longitude hours_type is_active");

          const pharmacies = invs
            .filter((i) => i.pharmacy_id && i.pharmacy_id.is_active)
            .map((i) => {
              const dist = hasCoords
                ? Number(calcDistKm(lat, lng, i.pharmacy_id.latitude, i.pharmacy_id.longitude).toFixed(2))
                : null;
              return {
                pharmacy_id: i.pharmacy_id._id.toString(),
                name: i.pharmacy_id.name,
                address: i.pharmacy_id.address,
                phone: i.pharmacy_id.phone_number,
                distance_km: dist,
                price: i.price
              };
            })
            .filter((p) => !hasCoords || p.distance_km <= radius);

          return { requested_name: medName, medicine: med, pharmacies };
        })
      )
    ]);

    const interactions = interactionResults.filter((x) => x !== null);

    // 3. Greedy fewest-stops pharmacy optimizer
    const remaining = medicineLookups.filter((m) => m.medicine && m.pharmacies.length > 0);
    const unavailable = medicineLookups
      .filter((m) => !m.medicine || m.pharmacies.length === 0)
      .map((m) => ({
        requested_name: m.requested_name,
        reason: m.medicine ? "Out of stock nearby" : "Not in database"
      }));

    const pharmacyMap = new Map();
    for (const item of remaining) {
      for (const p of item.pharmacies) {
        if (!pharmacyMap.has(p.pharmacy_id)) {
          pharmacyMap.set(p.pharmacy_id, { ...p, covers: [] });
        }
        pharmacyMap.get(p.pharmacy_id).covers.push({
          medicine_id: item.medicine._id,
          name: item.medicine.name,
          price: p.price
        });
      }
    }

    const coveredMedIds = new Set();
    const pickupPlan = [];
    const candidates = Array.from(pharmacyMap.values());

    while (coveredMedIds.size < remaining.length && candidates.length > 0) {
      candidates.sort((a, b) => {
        const aNew = a.covers.filter((c) => !coveredMedIds.has(c.medicine_id.toString())).length;
        const bNew = b.covers.filter((c) => !coveredMedIds.has(c.medicine_id.toString())).length;
        if (bNew !== aNew) return bNew - aNew;
        return (a.distance_km ?? 999) - (b.distance_km ?? 999);
      });

      const best = candidates[0];
      const newlyCovered = best.covers.filter((c) => !coveredMedIds.has(c.medicine_id.toString()));
      if (newlyCovered.length === 0) break;

      newlyCovered.forEach((c) => coveredMedIds.add(c.medicine_id.toString()));
      pickupPlan.push({
        pharmacy_id: best.pharmacy_id,
        pharmacy_name: best.name,
        address: best.address,
        phone: best.phone,
        distance_km: best.distance_km,
        medicines_to_pick_up: newlyCovered
      });
    }

    res.status(200).json({
      total_extracted: extractedNames.length,
      truncated_to_max_8: rawNames.length > 8,
      interactions_found: interactions.length,
      interactions,
      stops_needed: pickupPlan.length,
      pickup_plan: pickupPlan,
      unavailable_medicines: unavailable,
      note: "Plan only — review and confirm via POST /api/intimations to reserve stock."
    });
  } catch (error) {
    console.error("planPrescriptionPickup error:", error.message);
    res.status(500).json({ message: "Server Error" });
  }
};
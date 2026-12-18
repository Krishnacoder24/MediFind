import Medicine from "../models/medicineModel.js";
import Inventory from "../models/inventoryModel.js";
import { extractMedicinesFromPrescription } from "../services/aiService.js";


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
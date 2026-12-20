import mongoose from "mongoose";
import Patient from "../models/patientModel.js";
import PatientMedicine from "../models/patientMedicineModel.js"
import Medicine from "../models/medicineModel.js";


// @desc Get all saved & scheduled medicines in the logged-in patient's cabinet
// @route GET /api/patient/medicines?type=scheduled
// @access Protected (Patient only)

export const getPatientMedicines = async(req,res) =>{
  try{
    const patient = await Patient.findOne({user_id:req.user.user_id});
    if(!patient){
      return res.status(404).json({message:"Patient profile not found"});
    }

    const filter = {patient_id:patient._id};
    if(req.query.type){
      filter.type= req.query.type;
    }

    const records = await PatientMedicine.find(filter).populate("medicine_id","name generic_name brand_name dosage_form strength").sort({createdAt:-1});

    const medicines = records.map((item)=>({
      ...item.toObject(),
      is_low_stock:item.quantity_remaining<=item.low_quantity_threshold
    }));

    res.status(200).json({
      count:medicines.length,
      medicines
    });
  }
  catch(error){
    console.error("getPatientMedicines error:",error.message);
    res.status(500).json({message:"Server Error"});
  }
};


// @desc Add a medicine to the patient's cabinet (scheduled, as_needed, or saved)
// @route POST /api/patient/medicines
// @access Protected (Patient only)

export const addPatientMedicine = async(req,res)=>{
  try{
    const patient = await Patient.findOne({user_id:req.user.user_id});
    if(!patient){
      return res.status(404).json({message:"Patient profile not found"});
    }

      const {
            medicine_id,
            type,
            quantity_remaining,
            low_quantity_threshold,
            morning_time,
            afternoon_time,
            evening_time,
            start_date,
            end_date,
            notes
        } = req.body;

       if (!medicine_id || !mongoose.Types.ObjectId.isValid(medicine_id)) {
            return res.status(400).json({ message: "Valid medicine_id is required" });
        }

      if (!["scheduled", "as_needed", "saved"].includes(type)) {
          return res.status(400).json({
              message: "type must be 'scheduled', 'as_needed', or 'saved'"
          });
      }

      const medicineExists = await Medicine.findById(medicine_id);
      if (!medicineExists) {
          return res.status(404).json({ message: "Medicine not found in database" });
      }    

      const item = await PatientMedicine.create({
            patient_id: patient._id,
            medicine_id,
            type,
            quantity_remaining: quantity_remaining ?? 0,
            low_quantity_threshold: low_quantity_threshold ?? 5,
            morning_time: morning_time ?? null,
            afternoon_time: afternoon_time ?? null,
            evening_time: evening_time ?? null,
            start_date: start_date ?? null,
            end_date: end_date ?? null,
            notes: notes ?? null
        }); 


        res.status(201).json({
          message:"Medicine added to your cabinet",
          item:{
            ...item.toObject(),
            is_low_stock:item.quantity_remaining<=item.low_quantity_threshold
          }
        });
  }
  catch(error){
    console.error("addPatientMedicine error:",error.message);
    res.status(500).json({message:"Server Error"});
  }
};


// @desc Update quantity_remaining, schedule times, or notes for a cabinet item
// @route PUT /api/patient/medicines/:id
// @access Protected (Patient only)

export const updatePatientMedicine = async(req,res) =>{
  try{
    const {id} = req.params;
    if(!mongoose.Types.ObjectId.isValid(id)){
       return res.status(400).json({message:"Invalid cabinet item ID"});
    }

    const patient = await Patient.findOne({user_id:req.user.user_id});
    if(!patient){
      return res.status(404).json({message:"Patient profile not found"});
    }

     const allowedFields = [
            "type",
            "quantity_remaining",
            "low_quantity_threshold",
            "morning_time",
            "afternoon_time",
            "evening_time",
            "start_date",
            "end_date",
            "is_active",
            "notes"
        ];

    const updates = {};
        for (const field of allowedFields) {
            if (req.body[field] !== undefined) {
                updates[field] = req.body[field];
            }
        }
        
        
        const updated = await PatientMedicine.findOneAndUpdate(
          {_id:id,patient_id:patient._id},
          updates,
          {new:true,runValidators:true}
        );

        if(!updated){
          return res.status(404).json({message:"Medicine not found in your cabinet"});
        }

        res.status(200).json({
          message:"Medicine cabinet updates",
          item:{
            ...updated.toObject(),
            is_low_stock:updated.quantity_remaining<=updated.low_quantity_threshold
          }
        });
  }
  catch(error){
    console.error("updatePatientMedicine error:",error.message);
    res.status(500).json({message:"Server Error"});
  }
};



// @desc Remove a medicine from the patient's cabinet
// @route DELETE /api/patient/medicines/:id
// @access Protected (Patient only)
export const deletePatientMedicine = async(req,res) =>{
  try{
    const {id} = req.params;
    if(!mongoose.Types.ObjectId.isValid(id)){
      return res.status(400).json({message:"Invalid cabinet item ID"});
    }

    const patient = await Patient.findOne({user_id:req.user.user_id});
    if(!patient){
      return res.status(404).json({message:"Patient profile not found"});
    }

    const deleted = await PatientMedicine.findOneAndDelete({
      _id:id,
      patient_id:patient._id
    });

    if(!deleted){
      return res.status(404).json({message:"Medicine not found in your cabinet"});
    }

    res.status(200).json({message:"Medicine removed from cabinet"});
  }
  catch(error){
    console.error("deletePatientMedicine error:",error.message);
    res.status(500).json({message:"Server Error"});
  }
};


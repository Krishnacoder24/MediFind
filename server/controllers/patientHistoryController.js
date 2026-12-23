import mongoose from "mongoose";
import Patient from "../models/patientModel.js";
import PatientMedicalHistory from "../models/patientMedicalHistoryModel.js";
import Disease from "../models/diseaseModel.js";
import MedicineDisease from "../models/medicineDiseaseModel.js";


// @desc Get all medical conditions for the logged-in patient
// @route GET /api/patient/history
// @access Protected (Patient only)

export const getMedicalHistory = async(req,res) =>{
  try{
    const patient = await Patient.findOne({user_id:req.user.user_id});
    if(!patient){
      return res.status(404).json({message:"Patient profile not found"});
    }

    const history = await PatientMedicalHistory.find({patient_id:patient._id}).populate("disease_id","name description category symptoms")
    .sort({createdAt:-1});

    res.status(200).json({
      count:history.length,
      history
    });
  }
  catch(error){
    console.error("getMedicalHistory error:",error.message);
    res.status(500).json({message:"Server Error"});
  }
};


// @desc Add a disease/condition to the logged-in patient's medical history
// @route POST /api/patient/history
// @access Protected (Patient only)

export const addMedicalHistory = async(req,res)=>{
  try{
    const patient = await Patient.findOne({user_id:req.user.user_id});
    if(!patient){
      return res.status(404).json({message:"Patient profile not found"});
    }

    const {
      disease_id,
      diagnosed_date,
      severity,
      is_current,
      doctor_name,
      notes
    } = req.body;

    if(!disease_id || !mongoose.Types.ObjectId.isValid(disease_id)){
      return res.status(400).json({message:"Valid disease_id is required"});
    }

    if(severity!==undefined && severity!==null && !["mild","moderate","severe"].includes(severity)){
      return res.status(400).json({message:"severity must be 'mild','moderate', or 'severe'"});
    }

    const diseaseExists = await Disease.findById(disease_id);
    if(!diseaseExists){
      return res.status(404).json({message:"Disease not found in database"});
    }

    // Prevent duplicate condition entry for the same patient
    const existing = await PatientMedicalHistory.findOne({
      patient_id:patient._id,
      disease_id
    });

    if(existing){
      return res.status(400).json({message:"This condition is already in your medical history"});
    }

    const record = await PatientMedicalHistory.create({
            patient_id: patient._id,
            disease_id,
            diagnosed_date: diagnosed_date ?? null,
            severity: severity ?? null,
            is_current: is_current ?? true,
            doctor_name: doctor_name ?? null,
            notes: notes ?? null  
    });

    res.status(201).json({
      message:"Condition added to medical history",
      record
    });
  }
  catch(error){
    console.error("addMedicalHistory error:",error.message);
    res.status(500).json({message:"Server Error"});
  }
};


// @desc Remove a condition from the logged-in patient's medical history
// @route DELETE /api/patient/history/:id
// @access Protected (Patient only)

export const deleteMedicalHistory = async(req,res)=>{
  try{
    const {id} = req.params;
    if(!mongoose.Types.ObjectId.isValid(id)){
      return res.status(400).json({message:"Invalid history record ID"});
    }

    const patient = await Patient.findOne({user_id:req.user.user_id});
    if(!patient){
      return res.status(404).json({message:"Patient profile not found"});
    }

    const deleted = await PatientMedicalHistory.findOneAndDelete({
      _id:id,
      patient_id:patient._id
    });

    if(!deleted){
      return res.status(404).json({message:"Medical history record not found"});
    }

    res.status(200).json({message:"Condition removed from medical history"});
  }
  catch(error){
    console.error("deleteMedicalHistory error:",error.message);
    res.status(500).json({message:"Server Error"});
  }
};



// @desc Get recommended medicines for all current conditions in the patient's history
// @route GET /api/patient/history/medicines
// @access Protected (Patient only)
export const getRecommendedMedicines = async(req,res)=>{
  try{
    const patient = await Patient.findOne({user_id:req.user.user_id});
    if(!patient){
      return res.status(404).json({message:"Patient profile not found"});
    }

    const conditions = await PatientMedicalHistory.find({
      patient_id:patient._id,
      is_current:true
    }).select("disease_id");

    if(conditions.length===0){
      return res.status(200).json({
        count:0,
        recommendations:[]
      });
    }

    const diseaseIds = conditions.map((c)=> c.disease_id);

    const recommendations = await MedicineDisease.find({
      disease_id:{$in:diseaseIds}
    })
    .populate("disease_id","name category")
    .populate("medicine_id","name generic_name brand_name dosage_form strength prescription_required");

    res.status(200).json({
      count:recommendations.length,
      recommendations
    });
  }
  catch(error){
    console.error("getRecommendedMedicines error:",error.message);
    res.status(500).json({message:"Server Error"});
  }
};
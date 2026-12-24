import mongoose from "mongoose";
import Alert from "../models/alertModel.js";
import Medicine from "../models/medicineModel.js";
import Pharmacy from "../models/pharmacyModel.js";


// @desc Get all alerts for the current logged-in user (patient or pharmacist)
// @route GET /api/alerts?unread=true
// @access Protected
export const getUserAlerts = async(req,res)=>{
  try{
    const filter = {receiver_id:req.user.user_id};
    if(req.query.unread==="true"){
      filter.is_read = false;
    }

    const alerts = await Alert.find(filter)
      .populate("medicine_id","name generic_name brand_name strength")
      .populate("pharmacy_id","name address city")
      .sort({createdAt:-1});

    const unreadCount = alerts.filter((a)=> !a.is_read).length;

    res.status(200).json({
      count:alerts.length,
      unread_count:unreadCount,
      alerts
    });
  }

  catch(error){
    console.error("getUserAlerts error:",error.message);
    res.status(500).json({message:"Server Error"});
  }
};


// @desc Mark a specific alert as read
// @route PUT /api/alerts/:id/read
// @access Protected

export const markAlertAsRead = async(req,res) =>{
  try{
    const {id} = req.params;
    if(!mongoose.Types.ObjectId.isValid(id)){
      return res.status(400).json({message:"Invalid alert ID"});
    }

    const updated = await Alert.findOneAndUpdate(
      {_id:id,receiver_id:req.user.user_id},
      {is_read:true},
      {new:true}
    );

    if(!updated){
      return res.status(404).json({message:"Alert not found"});
    }

    res.status(200).json({
      message:"Alert marked as read",
      alert:updated
    });
  }
    catch(error){
      console.error("markAlertAsRead error:",error.message);
      res.status(500).json({message:"Server Error"});
  }
};


// @desc Patient sets a restock notification for an out-of-stock medicine
// @route POST /api/alerts/restock
// @access Protected (Patient only)

export const createRestockAlert  = async(req,res) =>{
  try{
    const {medicine_id,pharmacy_id} = req.body;

    if(!medicine_id || !mongoose.Types.ObjectId.isValid(medicine_id)){
      return res.status(400).json({message:"Valid medicine_id is required"});
    }

    const medicine = await Medicine.findById(medicine_id).select("name");
    if(!medicine){
      return res.status(404).json({message:"Medicine not found in database"});
    }

    let validPharmacyId = null;
    if(pharmacy_id){
      if(!mongoose.Types.ObjectId.isValid(pharmacy_id)){
        return res.status(400).json({message:"Invalid pharmacy_id"});
      }
      const pharmacy = await Pharmacy.findById(pharmacy_id).select("name");
      if(!pharmacy){
        return res.status(404).json({message:"Pharmacy not found"});
      }

      validPharmacyId = pharmacy._id;
    }


    const existing = await Alert.findOne({
          receiver_id: req.user.user_id,
            medicine_id,
            pharmacy_id: validPharmacyId,
            alert_type: "restock_available",
            is_read: false    
    });

    if(existing){
      return res.status(400).json({
        message:"You already have an active restock alert for this medicine"
      });
    }

    const alert = await Alert.create({
            receiver_id: req.user.user_id,
            medicine_id,
            pharmacy_id: validPharmacyId,
            alert_type: "restock_available",
            message: `Restock notification set for ${medicine.name}`,
            is_read: false  
    });

    res.status(201).json({
      message:"Restock alert created successfully",
      alert
    });
  }
  catch(error){
    console.error("CreateRestockAlert error:",error.message);
    res.status(500).json({message:"Server Error"});
  }
};
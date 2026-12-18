import mongoose from "mongoose";
import Inventory from "../models/inventoryModel.js";
import Medicine from "../models/medicineModel.js";

// Compute readable stock_status from Inventory fields
const getStockStatus = (item) =>{
  if(!item.is_available || item.quantity_in_stock<=0) return "out_of_stock";
  if(item.quantity_in_stock<=item.low_stock_threshold) return "low_stock";
  return "in_stock";
};


// @desc Get all medicines in the logged-in pharmacy's inventory
// @route GET/api/pharmacy/inventory
// @access Protected (Pharmacist only)

export const getPharmacyInventory = async(req,res) =>{
  try{
    const records = await Inventory.find({pharmacy_id:req.user.pharmacy_id}).populate("medicine_id","name generic_name brand_name dosage_form strength").sort({updatedAt:-1});

    const inventory = records.map((item)=>({
      ...item.toObject(),
      stock_status: getStockStatus(item)
    }));

    res.status(200).json({
      count:inventory.length,
      inventory
    });
  }
  catch(error){
    console.error("getPharmacyInventory error.",error.message);
    res.status(500).json({message:"Server Error"});
  }
};






// @desc Add a new medicine to the logged-in pharmacy's inventory
// @route POST /api/pharmacy/inventory
// @access Protected (Pharmacist only)
export const addMedicineToInventory = async (req, res) => {
    try {
        const {
            medicine_id,
            quantity_in_stock,
            price,
            expiry_date,
            low_stock_threshold
        } = req.body;

        if (!medicine_id || !mongoose.Types.ObjectId.isValid(medicine_id)) {
            return res.status(400).json({ message: "Valid medicine_id is required" });
        }

        if (quantity_in_stock === undefined || quantity_in_stock < 0) {
            return res.status(400).json({ message: "Valid quantity_in_stock (>= 0) is required" });
        }

        if (price === undefined || price < 0) {
            return res.status(400).json({ message: "Valid price (>= 0) is required" });
        }

        if (!expiry_date) {
            return res.status(400).json({ message: "expiry_date is required" });
        }

        const medicineExists = await Medicine.findById(medicine_id);
        if (!medicineExists) {
            return res.status(404).json({ message: "Medicine not found in database" });
        }

        // Prevent duplicate entry for the same pharmacy + medicine
        const existing = await Inventory.findOne({
            pharmacy_id: req.user.pharmacy_id,
            medicine_id
        });
        if (existing) {
            return res.status(400).json({
                message: "This medicine is already in your inventory. Use PUT to update it."
            });
        }

        const item = await Inventory.create({
            pharmacy_id: req.user.pharmacy_id, // RLS: always from JWT, never req.body
            medicine_id,
            quantity_in_stock,
            price,
            expiry_date,
            low_stock_threshold: low_stock_threshold ?? 30,
            is_available: quantity_in_stock > 0,
            last_updated: new Date()
        });

        res.status(201).json({
            message: "Medicine added to inventory",
            item: {
                ...item.toObject(),
                stock_status: getStockStatus(item)
            }
        });
    } catch (error) {
        console.error("addMedicineToInventory error:", error.message);
        res.status(500).json({ message: "Server Error" });
    }
};


// @desc Update stock, quantity, price, or expiry for a medicine in this pharmacy
// @route PUT /api/pharmacy/inventory/:medicineId
// @access Protected (Pharmacist only)
export const updateInventoryItem = async(req,res) =>{
  try{
    const {medicineId} = req.params;

    if(!mongoose.Types.ObjectId.isValid(medicineId)){
      return res.status(400).json({message:"Invalid medicineId"});
    }

    const {
      quantity_in_stock,
       expiry_date,
        price,
        low_stock_threshold,
        is_available,
        stock_status
    } = req.body;

    const updates = {last_updated:new Date()};

    if(quantity_in_stock!==undefined){
      if(quantity_in_stock<0){
        return res.status(400).json({message:"quantity_in_stock cannot be negative"});
      }

      updates.quantity_in_stock = quantity_in_stock;
      updates.is_available = quantity_in_stock>0;
    }

    if(expiry_date!==undefined) updates.expiry_date = expiry_date;
    if(price!==undefined) updates.price = price;
    if(low_stock_threshold!==undefined) updates.low_stock_threshold = low_stock_threshold;
    if(is_available!== undefined) updates.is_available = is_available;


    // Allow optional stock_status string from request body 
    if(stock_status==="out_of_stock") updates.is_available = false;
    if(stock_status==="in_stock" || stock_status==="low_stock"){
      updates.is_available = true;
    }


    // Scoped to req.user.pharmacy_id so a pharmacy can only update its own inventory
    const updated = await Inventory.findOneAndUpdate(
      {pharmacy_id: req.user.pharmacy_id,medicine_id:medicineId},
      updates,
      {new:true,runValidators:true}
    );

    if(!updated){
      return res.status(404).json({
        message:"Medicine not found in your pharmacy's inventory"
      });
    }

    res.status(200).json({
      message:"Inventory updated successfully",
      item:{
        ...updated.toObject(),
        stock_status:getStockStatus(updated)
      }
    });
  }
  catch(error){
    console.error("updateInventoryItem error:",error.message);
    res.status(500).json({message:"Server Error"});
  }
};


// @desc Remove a medicine from the logged-in pharmacy's inventory
// @route DELETE /api/pharmacy/inventory/:medicineId
// @access Protected (Pharmacist only)
export const deleteInventoryItem = async(req,res)=>{
  try{
    const {medicineId} = req.params;

    if(!mongoose.Types.ObjectId.isValid(medicineId)){
      return res.status(400).json({message:"Invalid medicineId"})
    }

    // Scoped to req.user.pharmacy_id so a pharmacy can only deleter its own inventory
    const deleted = await Inventory.findOneAndDelete({
      pharmacy_id:req.user.pharmacy_id,
      medicine_id:medicineId
    });

    if(!deleted){
      return res.status(404).json({
        message:"Medicine not found in your pharmacy's inventory"
      });
    }

      res.status(200).json({
        message:"Medicine removed from inventory"
      });
  }
  catch(error){
    console.error("deleteInventoryItem error:",error.message);
    res.status(500).json({message:"Server Error"});
  }
};
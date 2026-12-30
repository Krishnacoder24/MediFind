import mongoose from "mongoose";
import Inventory from "../models/inventoryModel.js";
import Medicine from "../models/medicineModel.js";
import {Readable} from "stream";
import csv from "csv-parser";
import { buffer } from "stream/consumers";
import SearchLog from "../models/searchLogModel.js"
import Pharmacy from "../models/pharmacyModel.js"
import Alert from "../models/alertModel.js";
import { generateReorderAdvisory } from "../services/aiService.js";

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



// Parse CSV Buffer into an array of row objects
const parseCsvBuffer = (buffer) =>{
  return new Promise((resolve,reject)=>{
    const rows = [];
    Readable.from(buffer)
      .pipe(csv({mapHeaders:({header})=> header.trim().toLowerCase()}))
      .on("data",(row)=>rows.push(row))
      .on("end",() => resolve(rows))
      .on("error",(err) => reject(err));
  });
};


// @desc Bulk upsert medicines into pharmacy inventory via CSV
// @route POST /api/pharmacy/inventory/bulk
// @access Protected (Pharmacist only

export const bulkUploadInventory = async(req,res) =>{
  try{
    if(!req.file){
      return res.status(400).json({
        message:"Please upload a CSV file using the 'file' field" 
      });
    }

    const rows = await parseCsvBuffer(req.file.buffer);
        if (rows.length === 0) {
            return res.status(400).json({ message: "CSV file is empty" });
        }

   
    // Pre load all medicines once into a lowercase lookup Map for fast matching
    
    const allMedicines = await Medicine.find().select("_id name generic_name brand_name");
    const medicineMap = new Map();
    for(const med of allMedicines){
       if(med.name) medicineMap.set(med.name.trim().toLowerCase(),med._id);
       if(med.generic_name) medicineMap.set(med.generic_name.trim().toLowerCase(),med._id);
       if(med.brand_name) medicineMap.set(med.brand_name.trim().toLowerCase(),med._id);
    }

    const bulkOps = [];
    const failedRows = [];
    const defaultExpiry = new Date();
    defaultExpiry.setFullYear(defaultExpiry.getFullYear() + 1); // 1 year ahead


    rows.forEach((row,index)=>{
      const rowNumber = index + 2 // Row 1 is CSV header
      const rawName = row.medicine_name?.trim();
      const qty = Number(row.quantity);
      const rawStatus = row.stock_status?.trim().toLowerCase();


      if(!rawName){
        failedRows.push({row:rowNumber,medicine_name:"",reason:"Missing medicine_name"});
        return;
      }

      const medicineId = medicineMap.get(rawName.toLowerCase());
      if (!medicineId) {
          failedRows.push({ row: rowNumber, medicine_name: rawName, reason: "Medicine not found in database" });
          return;
      }

      if(row.quantity===undefined || row.quantity==="" || Number.isNaN(qty) || qty<0){
        failedRows.push({row:rowNumber,medicine_name:rawName,reason:"Invalid quantity (must be>=0)"});
        return;
      }


      // Determine is_avialable from stock_status or quantity
      let isAvailable = qty>0;
      if(rawStatus==="out_of_stock") isAvailable=false;
      else if(rawStatus==="in_stock" || rawStatus==="low_stock") isAvailable = true;

      
      const setFields = {
        quantity_in_stock:qty,
        is_available:isAvailable,
        last_updated:new Date()
      };

      const setOnInsertFields = {
        low_stock_threshold:30,
        price:0,
        expiry_date:defaultExpiry
      };

      bulkOps.push({
        updateOne:{
          filter:{pharmacy_id:req.user.pharmacy_id,medicine_id:medicineId},
          update:{
            $set:setFields,
            $setOnInsert:setOnInsertFields
          },
          upsert:true
        }
      });
    });

    if(bulkOps.length>0){
      await Inventory.bulkWrite(bulkOps);
    }

    res.status(200).json({
      total_rows:rows.length,
      success_count:bulkOps.length,
      failed_count:failedRows.length,
      failed_rows:failedRows
    });
  }
  catch(error){
    console.error("bulkUploadInventory error:",error.message);
    res.status(500).json({message:"Server Error"});
  }
};




// @desc Get top 20 most-searched medicines in the pharmacy's city/pincode + whether pharmacy stocks them
// @route GET /api/pharmacy/heatmap?pharmacy_id=xxx
// @access Protected (Pharmacist only)
export const getShortageHeatmap = async(req,res) =>{
  try{
    const pharmacyId = req.query.pharmacy_id || req.user.pharmacy_id;

    if(!mongoose.Types.ObjectId.isValid(pharmacyId)){
      return res.status(400).json({message:"Invalid pharmacy_id"});
    }

    const pharmacy = await Pharmacy.findById(pharmacyId).select("name city pincode");
    if(!pharmacy){
      return res.status(404).json({message:"Pharmacy not found"});
    }

    const matchStage = {
      $or:[
        {pincode:pharmacy.pincode},
        {city:new RegExp(`^${pharmacy.city}$`, "i")}
      ]
    };

    const range = req.query.range;
    if (range === "today" || range === "week" || range === "month") {
      const since = new Date();
      if (range === "today") {
        since.setHours(0, 0, 0, 0);
      } else if (range === "week") {
        since.setDate(since.getDate() - 7);
      } else if (range === "month") {
        since.setDate(since.getDate() - 30);
      }
      matchStage.createdAt = { $gte: since };
    }

    // 1. Aggregate SearchLog in this pharmacy's city or pincode, grouped by medicine_id
    const topSearches = await SearchLog.aggregate([
      {
        $match: matchStage
      },
      {
        $group:{
          _id:"$medicine_id",
          search_count:{$sum:1},
          unmet_demand_count:{
            $sum:{$cond:[{$eq:["$found_nearby",false]},1,0]}
          }
        }
      },
      {$sort:{search_count:-1}},
      {$limit:20},
      {
        $lookup:{
          from:"medicines",
          localField:"_id",
          foreignField:"_id",
          as:"medicine"
        }
      },
      {$unwind:"$medicine"}
    ]);


    // 2. Fetch this pharmacy's Inventory for those top 20 medicines in one query
    const medicineIds = topSearches.map((item)=>item._id);
    const inventoryRecords = await Inventory.find({
      pharmacy_id:pharmacy._id,
      medicine_id:{$in:medicineIds}
    });

    const inventoryMap = new Map();
    for(const inv of inventoryRecords){
      inventoryMap.set(inv.medicine_id.toString(),inv);
    }


    // 3. Merge search counts with pharmacy stock status
    const heatmap = topSearches.map((item)=>{
      const inv = inventoryMap.get(item._id.toString());
      const stocked = Boolean(inv && inv.is_available && inv.quantity_in_stock>0);

      return {
          medicine_id: item._id,
                name: item.medicine.name,
                generic_name: item.medicine.generic_name,
                brand_name: item.medicine.brand_name,
                strength: item.medicine.strength,
                search_count: item.search_count,
                unmet_demand_count: item.unmet_demand_count,
                stocked_by_pharmacy: stocked,
                quantity_in_stock: inv ? inv.quantity_in_stock : 0
      };
    });

    res.status(200).json({
         pharmacy: {
                _id: pharmacy._id,
                name: pharmacy.name,
                city: pharmacy.city,
                pincode: pharmacy.pincode
            },
            count: heatmap.length,
            heatmap
    });
  }
  catch(error){
    console.error("getShortageHeatmap error:",error.message);
    res.status(500).json({message:"Server Error"});
  }
};

// @desc Agentic Pharmacist Reorder & Demand Advisor (Read-only summary; pharmacist decides)
// @route GET /api/pharmacy/advisor
// @access Protected (Pharmacist only)
export const getReorderAdvisor = async (req, res) => {
  try {
    const pharmacy = await Pharmacy.findById(req.user.pharmacy_id).select("name city pincode");
    if (!pharmacy) {
      return res.status(404).json({ message: "Pharmacy not found" });
    }

    const sixtyDaysFromNow = new Date();
    sixtyDaysFromNow.setDate(sixtyDaysFromNow.getDate() + 60);

    const [inventoryRecords, topSearches] = await Promise.all([
      Inventory.find({ pharmacy_id: pharmacy._id }).populate("medicine_id", "name generic_name strength"),
      SearchLog.aggregate([
        {
          $match: {
            $or: [{ pincode: pharmacy.pincode }, { city: new RegExp(`^${pharmacy.city}$`, "i") }]
          }
        },
        {
          $group: {
            _id: "$medicine_id",
            search_count: { $sum: 1 },
            unmet_demand_count: { $sum: { $cond: [{ $eq: ["$found_nearby", false] }, 1, 0] } }
          }
        },
        { $sort: { search_count: -1 } },
        { $limit: 20 },
        { $lookup: { from: "medicines", localField: "_id", foreignField: "_id", as: "medicine" } },
        { $unwind: "$medicine" }
      ])
    ]);

    const invMap = new Map();
    const urgentRestock = [];
    const expiringSoon = [];

    for (const inv of inventoryRecords) {
      if (!inv.medicine_id) continue;
      invMap.set(inv.medicine_id._id.toString(), inv);

      if (inv.quantity_in_stock <= inv.low_stock_threshold) {
        urgentRestock.push({
          medicine_id: inv.medicine_id._id,
          name: inv.medicine_id.name,
          strength: inv.medicine_id.strength,
          quantity_in_stock: inv.quantity_in_stock,
          low_stock_threshold: inv.low_stock_threshold
        });
      }

      if (inv.expiry_date && new Date(inv.expiry_date) <= sixtyDaysFromNow && inv.quantity_in_stock > 0) {
        expiringSoon.push({
          medicine_id: inv.medicine_id._id,
          name: inv.medicine_id.name,
          quantity_in_stock: inv.quantity_in_stock,
          expiry_date: inv.expiry_date
        });
      }
    }

    const newOpportunities = topSearches
      .filter((s) => {
        const inv = invMap.get(s._id.toString());
        return !inv || !inv.is_available || inv.quantity_in_stock <= 0;
      })
      .map((s) => ({
        medicine_id: s._id,
        name: s.medicine.name,
        strength: s.medicine.strength,
        search_count: s.search_count,
        unmet_demand_count: s.unmet_demand_count
      }));

    const aiAdvisory = await generateReorderAdvisory(
      pharmacy.name,
      urgentRestock,
      newOpportunities,
      expiringSoon
    );

    res.status(200).json({
      pharmacy: { _id: pharmacy._id, name: pharmacy.name, city: pharmacy.city },
      ai_summary: aiAdvisory,
      urgent_restock: urgentRestock,
      new_demand_opportunities: newOpportunities,
      expiring_soon: expiringSoon,
      note: "Advisory summary only — review and decide which items to order."
    });
  } catch (error) {
    console.error("getReorderAdvisor error:", error.message);
    res.status(500).json({ message: "Server Error" });
  }
};

// @desc Get pharmacy analytics: patients found, weekly top searches, stockout history, 30/60/90d expiry
// @route GET /api/pharmacy/analytics
// @access Protected (Pharmacist only)
export const getPharmacyAnalytics = async (req, res) => {
  try {
    const pharmacy = await Pharmacy.findById(req.user.pharmacy_id).select("name city pincode");
    if (!pharmacy) {
      return res.status(404).json({ message: "Pharmacy not found" });
    }

    const areaFilter = {
      $or: [
        { pincode: pharmacy.pincode },
        { city: new RegExp(`^${pharmacy.city}$`, "i") }
      ]
    };

    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

    const fourteenDaysAgo = new Date();
    fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 14);

    const [
      patientsFoundCount,
      totalAreaSearches,
      topSearchedWeek,
      inventoryItems,
      stockAlerts
    ] = await Promise.all([
      SearchLog.countDocuments({ ...areaFilter, found_nearby: true }),
      SearchLog.countDocuments(areaFilter),
      SearchLog.aggregate([
        { $match: { ...areaFilter, createdAt: { $gte: sevenDaysAgo } } },
        { $group: { _id: "$medicine_id", search_count: { $sum: 1 } } },
        { $sort: { search_count: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: "medicines",
            localField: "_id",
            foreignField: "_id",
            as: "medicine"
          }
        },
        { $unwind: "$medicine" },
        {
          $project: {
            medicine_id: "$_id",
            name: "$medicine.name",
            strength: "$medicine.strength",
            search_count: 1
          }
        }
      ]),
      Inventory.find({ pharmacy_id: pharmacy._id }).populate("medicine_id", "name strength generic_name"),
      Alert.find({
        $or: [{ pharmacy_id: pharmacy._id }, { receiver_id: req.user.user_id }],
        alert_type: { $in: ["low_stock", "out_of_stock", "expiry_warning"] },
        createdAt: { $gte: fourteenDaysAgo }
      }).sort({ createdAt: 1 })
    ]);

    // Build 14-day stock status alert history
    const historyMap = new Map();
    for (let i = 13; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      historyMap.set(key, { date: key.slice(5), low_stock_events: 0, out_of_stock_events: 0 });
    }

    for (const a of stockAlerts) {
      const key = new Date(a.createdAt).toISOString().slice(0, 10);
      const entry = historyMap.get(key);
      if (entry) {
        if (a.alert_type === "out_of_stock") entry.out_of_stock_events += 1;
        else entry.low_stock_events += 1;
      }
    }

    // Current stock breakdown + 30/60/90 day expiry buckets
    const now = new Date();
    const inDays = (date) => Math.ceil((new Date(date) - now) / (1000 * 60 * 60 * 24));

    const statusCounts = { in_stock: 0, low_stock: 0, out_of_stock: 0 };
    const expiring30 = [];
    const expiring60 = [];
    const expiring90 = [];

    for (const item of inventoryItems) {
      const st = getStockStatus(item);
      statusCounts[st] = (statusCounts[st] || 0) + 1;

      if (item.expiry_date) {
        const daysLeft = inDays(item.expiry_date);
        if (daysLeft >= 0 && daysLeft <= 90) {
          const row = {
            _id: item._id,
            medicine_id: item.medicine_id?._id,
            name: item.medicine_id?.name || "Unknown",
            strength: item.medicine_id?.strength || "",
            quantity_in_stock: item.quantity_in_stock,
            expiry_date: item.expiry_date,
            days_left: daysLeft
          };
          if (daysLeft <= 30) expiring30.push(row);
          if (daysLeft <= 60) expiring60.push(row);
          expiring90.push(row);
        }
      }
    }

    expiring30.sort((a, b) => a.days_left - b.days_left);
    expiring60.sort((a, b) => a.days_left - b.days_left);
    expiring90.sort((a, b) => a.days_left - b.days_left);

    res.status(200).json({
      pharmacy: { _id: pharmacy._id, name: pharmacy.name, city: pharmacy.city, pincode: pharmacy.pincode },
      patients_found_count: patientsFoundCount,
      total_area_searches: totalAreaSearches,
      top_searched_week: topSearchedWeek,
      stock_status_counts: statusCounts,
      stock_history: Array.from(historyMap.values()),
      expiry_alerts: {
        within_30_days: expiring30,
        within_60_days: expiring60,
        within_90_days: expiring90
      }
    });
  } catch (error) {
    console.error("getPharmacyAnalytics error:", error.message);
    res.status(500).json({ message: "Server Error" });
  }
};

// @desc Get pharmacy low-stock items (with qty & threshold) + patient restock demand counts
// @route GET /api/pharmacy/alerts-summary
// @access Protected (Pharmacist only)
export const getPharmacyAlertsSummary = async (req, res) => {
  try {
    const pharmacyId = req.user.pharmacy_id;

    const [inventoryItems, restockAgg] = await Promise.all([
      Inventory.find({ pharmacy_id: pharmacyId }).populate("medicine_id", "name strength generic_name"),
      Alert.aggregate([
        {
          $match: {
            alert_type: "restock_available",
            is_read: false,
            $or: [
              { pharmacy_id: new mongoose.Types.ObjectId(pharmacyId) },
              { pharmacy_id: null }
            ]
          }
        },
        {
          $group: {
            _id: "$medicine_id",
            waiting_patients: { $addToSet: "$receiver_id" },
            request_count: { $sum: 1 },
            latest_request: { $max: "$createdAt" }
          }
        },
        { $sort: { request_count: -1 } },
        {
          $lookup: {
            from: "medicines",
            localField: "_id",
            foreignField: "_id",
            as: "medicine"
          }
        },
        { $unwind: "$medicine" },
        {
          $project: {
            medicine_id: "$_id",
            name: "$medicine.name",
            strength: "$medicine.strength",
            generic_name: "$medicine.generic_name",
            waiting_patients_count: { $size: "$waiting_patients" },
            latest_request: 1
          }
        }
      ])
    ]);

    const lowStockAlerts = inventoryItems
      .filter((item) => !item.is_available || item.quantity_in_stock <= (item.low_stock_threshold ?? 30))
      .map((item) => ({
        _id: item._id,
        medicine_id: item.medicine_id?._id,
        name: item.medicine_id?.name || "Unknown Medicine",
        strength: item.medicine_id?.strength || "",
        generic_name: item.medicine_id?.generic_name || "",
        quantity_in_stock: item.quantity_in_stock,
        low_stock_threshold: item.low_stock_threshold ?? 30,
        stock_status: getStockStatus(item)
      }))
      .sort((a, b) => a.quantity_in_stock - b.quantity_in_stock);

    res.status(200).json({
      low_stock_count: lowStockAlerts.length,
      low_stock_alerts: lowStockAlerts,
      restock_requests_count: restockAgg.length,
      restock_requests: restockAgg
    });
  } catch (error) {
    console.error("getPharmacyAlertsSummary error:", error.message);
    res.status(500).json({ message: "Server Error" });
  }
};
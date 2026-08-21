import mongoose from "mongoose";

const medicineDiseaseSchema = new mongoose.Schema({
    medicine_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Medicine",
        required: true
    },
    disease_id: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Disease",
        required: true
    },
    usage_type: {
        type: String,
        enum: ["primary", "secondary", "preventive"],
        required: true


        // primary - main treatment 
        // secondary - supporting treatment
        // preventive - taken to prevent the disease
    }
}, { timestamps: true })


medicineDiseaseSchema.index({ medicine_id: 1, disease_id: 1 }, { unique: true });

const MedicineDisease = mongoose.model("MedicineDisease", medicineDiseaseSchema);

export default MedicineDisease
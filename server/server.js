// Import required packages

import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import authRoutes from './routes/authRoutes.js';
import medicineRoutes from './routes/medicineRoutes.js';
import prescriptionRoutes from './routes/prescriptionRoutes.js';
import pharmacyRoutes from "./routes/pharmacyRoutes.js";
import patientRoutes from "./routes/patientRoutes.js";
import alertRoutes from "./routes/alertRoutes.js";
import { startInventoryWatcher } from './services/realtimeService.js';
import { startStockAlertJobs } from './jobs/stockAlertJob.js';
import intimationRoutes from "./routes/intimationRoutes.js"; 
import adminRoutes from "./routes/adminRoutes.js";
import diseaseRoutes from "./routes/diseaseRoutes.js";

dotenv.config();   // Loading environment variables from .env file

connectDB();   // Connect to MongoDB
startInventoryWatcher();  
startStockAlertJobs();

const app = express();




app.use(express.json());   // Tell Express to understand JSON data sent in request

const allowedOrigins = [
  "https://medi-find-rose.vercel.app",
  "http://localhost:5173",
];
if (process.env.CLIENT_URL) {
  allowedOrigins.push(process.env.CLIENT_URL);
}

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);    // Allows the frontend to talk to the backend

app.use(helmet());   // Security headers to protect our website

app.use(morgan('dev'))  // Log every request to the terminal (great for debugging)


// ---  Routes ---
app.use('/api/auth', authRoutes);
app.use('/api/medicines', medicineRoutes);
app.use('/api/prescriptions',prescriptionRoutes);
app.use('/api/patient', patientRoutes);
app.use('/api/pharmacy', pharmacyRoutes);
app.use('/api/alerts',alertRoutes);
app.use('/api/intimations', intimationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/diseases', diseaseRoutes);


// Basic testing purpose
app.get('/medifind', (req, res) => {
    res.send("Medifind Server is running!");
});


// Start the server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});
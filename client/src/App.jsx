import { BrowserRouter, Routes, Route } from "react-router-dom";
import Navbar from "./components/Navbar";
import ProtectedRoute from "./components/ProtectedRoute";

import Home from "./pages/Home";
import MedicineSearch from "./pages/MedicineSearch.jsx";
import MedicineInfo from "./pages/MedicineInfo.jsx";
import AvailabilityMap from "./pages/AvailabilityMap.jsx";
import PhotoUpload from "./pages/PhotoUpload.jsx";
import InteractionChecker from "./pages/InteractionChecker.jsx";
import PatientLogin from "./pages/PatientLogin.jsx";
import PatientRegister from "./pages/PatientRegister.jsx";
import PatientDashboard from "./pages/PatientDashboard.jsx";
import MedicalHistory from "./pages/MedicalHistory.jsx";
import PharmacyLogin from "./pages/PharmacyLogin.jsx";
import PharmacyRegister from "./pages/PharmacyRegister.jsx";
import PharmacyDashboard from "./pages/PharmacyDashboard.jsx";
import Inventory from "./pages/Inventory.jsx";
import BulkCsvUpload from "./pages/BulkCsvUpload.jsx";
import Heatmap from "./pages/Heatmap.jsx";
import Alerts from "./pages/Alerts.jsx";

export default function App() {
    return (
        <BrowserRouter>
            <div className="min-h-screen bg-slate-50">
                <Navbar />
                <Routes>
                    {/* Public Routes */}
                    <Route path="/" element={<Home />} />
                    <Route path="/search" element={<MedicineSearch />} />
                    <Route path="/medicines/:id" element={<MedicineInfo />} />
                    <Route path="/medicines/:id/availability" element={<AvailabilityMap />} />
                    <Route path="/identify" element={<PhotoUpload />} />
                    <Route path="/interactions" element={<InteractionChecker />} />

                    {/* Auth Routes */}
                    <Route path="/patient/login" element={<PatientLogin />} />
                    <Route path="/patient/register" element={<PatientRegister />} />
                    <Route path="/pharmacy/login" element={<PharmacyLogin />} />
                    <Route path="/pharmacy/register" element={<PharmacyRegister />} />

                    {/* Protected Patient Routes */}
                    <Route
                        path="/patient/dashboard"
                        element={
                            <ProtectedRoute allowedRole="patient">
                                <PatientDashboard />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/patient/history"
                        element={
                            <ProtectedRoute allowedRole="patient">
                                <MedicalHistory />
                            </ProtectedRoute>
                        }
                    />

                    {/* Protected Pharmacist Routes */}
                    <Route
                        path="/pharmacy/dashboard"
                        element={
                            <ProtectedRoute allowedRole="pharmacist">
                                <PharmacyDashboard />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/pharmacy/inventory"
                        element={
                            <ProtectedRoute allowedRole="pharmacist">
                                <Inventory />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/pharmacy/inventory/bulk"
                        element={
                            <ProtectedRoute allowedRole="pharmacist">
                                <BulkCsvUpload />
                            </ProtectedRoute>
                        }
                    />
                    <Route
                        path="/pharmacy/heatmap"
                        element={
                            <ProtectedRoute allowedRole="pharmacist">
                                <Heatmap />
                            </ProtectedRoute>
                        }
                    />

                    {/* Shared Protected Route (Patient or Pharmacist) */}
                    <Route
                        path="/alerts"
                        element={
                            <ProtectedRoute>
                                <Alerts />
                            </ProtectedRoute>
                        }
                    />
                </Routes>
            </div>
        </BrowserRouter>
    );
}
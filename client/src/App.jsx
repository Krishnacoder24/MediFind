import { Suspense, lazy } from "react";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import ProtectedRoute from "./components/ProtectedRoute";
import AIAssistantDrawer from "./components/AIAssistantDrawer";

import Home from "./pages/Home";
import MedicineSearch from "./pages/MedicineSearch.jsx";
import MedicineInfo from "./pages/MedicineInfo.jsx";
import PatientLogin from "./pages/PatientLogin.jsx";
import PatientRegister from "./pages/PatientRegister.jsx";
import PharmacyLogin from "./pages/PharmacyLogin.jsx";

const AvailabilityMap = lazy(() => import("./pages/AvailabilityMap.jsx"));
const PhotoUpload = lazy(() => import("./pages/PhotoUpload.jsx"));
const InteractionChecker = lazy(() => import("./pages/InteractionChecker.jsx"));
const PatientDashboard = lazy(() => import("./pages/PatientDashboard.jsx"));
const MedicalHistory = lazy(() => import("./pages/MedicalHistory.jsx"));
const PharmacyRegister = lazy(() => import("./pages/PharmacyRegister.jsx"));
const PharmacyDashboard = lazy(() => import("./pages/PharmacyDashboard.jsx"));
const Inventory = lazy(() => import("./pages/Inventory.jsx"));
const BulkCsvUpload = lazy(() => import("./pages/BulkCsvUpload.jsx"));
const Heatmap = lazy(() => import("./pages/Heatmap.jsx"));
const PharmacyAnalytics = lazy(() => import("./pages/PharmacyAnalytics.jsx"));
const Alerts = lazy(() => import("./pages/Alerts.jsx"));
const AdminLogin = lazy(() => import("./pages/AdminLogin.jsx"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard.jsx"));

function PageLoader() {
    return (
        <div className="max-w-5xl mx-auto px-6 py-12 space-y-4">
            <div className="h-8 w-56 bg-slate-200 rounded animate-pulse" />
            <div className="h-44 bg-white border border-slate-200 rounded-2xl animate-pulse" />
        </div>
    );
}

export default function App() {
    return (
        <BrowserRouter>
            <div className="min-h-screen flex flex-col bg-slate-50">
                <Navbar />
                <main className="flex-1">
                    <Suspense fallback={<PageLoader />}>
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
                            <Route path="/admin/login" element={<AdminLogin />} />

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
                            <Route
                                path="/pharmacy/analytics"
                                element={
                                    <ProtectedRoute allowedRole="pharmacist">
                                        <PharmacyAnalytics />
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

                            {/* Super Admin Route */}
                            <Route
                                path="/admin/dashboard"
                                element={
                                    <ProtectedRoute allowedRole="admin">
                                        <AdminDashboard />
                                    </ProtectedRoute>
                                }
                            />
                        </Routes>
                    </Suspense>
                </main>
                <Footer />
                <AIAssistantDrawer />
            </div>
        </BrowserRouter>
    );
}

import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
    getMedicineAvailability,
    identifyMedicinePhoto,
    scanPrescription
} from "../services/medicineService";
import { addPatientMedicine } from "../services/patientService";

export default function PhotoUpload() {
    const { t } = useTranslation();
    const location = useLocation();
    const navigate = useNavigate();
    const [searchParams, setSearchParams] = useSearchParams();
    const activeTab = searchParams.get("tab") === "prescription" ? "prescription" : "medicine";

    const fileInputRef = useRef(null);
    const cameraInputRef = useRef(null);

    const [selectedFile, setSelectedFile] = useState(null);
    const [previewUrl, setPreviewUrl] = useState("");
    const [isDragging, setIsDragging] = useState(false);
    const [loading, setLoading] = useState(false);
    const [errorState, setErrorState] = useState(null);
    const [fallbackQuery, setFallbackQuery] = useState("");

    // Prescription scan state (separate upload zone)
    const rxFileInputRef = useRef(null);
    const rxCameraInputRef = useRef(null);
    const [rxFile, setRxFile] = useState(null);
    const [rxPreviewUrl, setRxPreviewUrl] = useState("");
    const [rxDragging, setRxDragging] = useState(false);
    const [rxLoading, setRxLoading] = useState(false);
    const [rxError, setRxError] = useState("");
    const [rxResults, setRxResults] = useState(null);
    const [bulkAdding, setBulkAdding] = useState(false);
    const [bulkMessage, setBulkMessage] = useState("");

    // Support file passed from Home page photo button
    useEffect(() => {
        if (location.state?.file) {
            handleFileSelect(location.state.file);
        }
    }, [location.state]);

    // Clean up object URL on unmount or file change
    useEffect(() => {
        return () => {
            if (previewUrl) URL.revokeObjectURL(previewUrl);
        };
    }, [previewUrl]);

    useEffect(() => {
        return () => {
            if (rxPreviewUrl) URL.revokeObjectURL(rxPreviewUrl);
        };
    }, [rxPreviewUrl]);

    const handleRxFileSelect = (file) => {
        if (!file) return;
        if (!file.type.startsWith("image/")) {
            setRxError("Please select a JPG, PNG, or WebP image of your prescription.");
            return;
        }
        if (rxPreviewUrl) URL.revokeObjectURL(rxPreviewUrl);
        setRxFile(file);
        setRxPreviewUrl(URL.createObjectURL(file));
        setRxError("");
        setRxResults(null);
        setBulkMessage("");
    };

    const handleRxClear = () => {
        if (rxPreviewUrl) URL.revokeObjectURL(rxPreviewUrl);
        setRxFile(null);
        setRxPreviewUrl("");
        setRxError("");
        setRxResults(null);
        setBulkMessage("");
        if (rxFileInputRef.current) rxFileInputRef.current.value = "";
        if (rxCameraInputRef.current) rxCameraInputRef.current.value = "";
    };

    const handleRxSubmit = async () => {
        if (!rxFile || rxLoading) return;
        setRxLoading(true);
        setRxError("");
        setRxResults(null);
        setBulkMessage("");
        try {
            const data = await scanPrescription(rxFile);
            setRxResults(data);
        } catch (err) {
            setRxError(err.response?.data?.message || "Could not read prescription. Please try a clearer photo.");
        } finally {
            setRxLoading(false);
        }
    };

    const handleBulkAddToCabinet = async () => {
        const token = localStorage.getItem("token");
        const role = localStorage.getItem("role");
        if (!token || role !== "patient") {
            navigate("/patient/login");
            return;
        }

        const matchedItems = (rxResults?.results || []).filter(
            (item) => item.found_in_db && item.medicine?._id
        );
        if (matchedItems.length === 0) return;

        setBulkAdding(true);
        setBulkMessage("");
        try {
            const outcomes = await Promise.allSettled(
                matchedItems.map((item) =>
                    addPatientMedicine({
                        medicine_id: item.medicine._id,
                        type: "saved",
                        quantity_remaining: 10,
                        notes: "Added from prescription scan"
                    })
                )
            );
            const addedCount = outcomes.filter((o) => o.status === "fulfilled").length;
            setBulkMessage(`Added ${addedCount} medicine${addedCount === 1 ? "" : "s"} to your cabinet!`);
        } catch {
            setBulkMessage("Failed to add medicines to cabinet.");
        } finally {
            setBulkAdding(false);
        }
    };

    const handleFileSelect = (file) => {
        if (!file) return;
        if (!file.type.startsWith("image/")) {
            setErrorState({
                title: "Unsupported file type",
                detail: "Please select a JPG, PNG, or WebP image of the medicine strip or box."
            });
            return;
        }
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setSelectedFile(file);
        setPreviewUrl(URL.createObjectURL(file));
        setErrorState(null);
    };

    const handleDrop = (e) => {
        e.preventDefault();
        setIsDragging(false);
        const file = e.dataTransfer.files?.[0];
        handleFileSelect(file);
    };

    const handleClear = () => {
        if (previewUrl) URL.revokeObjectURL(previewUrl);
        setSelectedFile(null);
        setPreviewUrl("");
        setErrorState(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
        if (cameraInputRef.current) cameraInputRef.current.value = "";
    };

    const preloadAvailability = async (medicineId) => {
        try {
            const coords = await new Promise((resolve) => {
                if (!navigator.geolocation) return resolve({ lat: 23.02, lng: 72.57 });
                navigator.geolocation.getCurrentPosition(
                    (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
                    () => resolve({ lat: 23.02, lng: 72.57 }),
                    { timeout: 1500 }
                );
            });
            return await getMedicineAvailability(medicineId, coords.lat, coords.lng, 5);
        } catch {
            return null;
        }
    };

    const handleSubmit = async () => {
        if (!selectedFile || loading) return;
        setLoading(true);
        setErrorState(null);

        try {
            const data = await identifyMedicinePhoto(selectedFile);

            if (data?.matches_found > 0 && data.medicines?.[0]?._id) {
                const matched = data.medicines[0];
                const availability = await preloadAvailability(matched._id);
                navigate(`/medicines/${matched._id}`, {
                    state: {
                        identified: data.identified,
                        availability
                    }
                });
                return;
            }

            // No catalog match found
            const detectedName = data?.identified?.name || "";
            setFallbackQuery(detectedName);
            setErrorState({
                title: "Could not identify — try searching by name",
                detail: data?.pending_review?.message ||
                    "We couldn't match this photo to a medicine in our catalog. Try searching manually below."
            });
        } catch (err) {
            setErrorState({
                title: "Could not identify — try searching by name",
                detail: err.response?.data?.message ||
                    "Try taking a clearer, well-lit photo of the medicine name or search manually below."
            });
        } finally {
            setLoading(false);
        }
    };

    const handleFallbackSearch = (e) => {
        e.preventDefault();
        const trimmed = fallbackQuery.trim();
        if (!trimmed) return;
        navigate(`/search?q=${encodeURIComponent(trimmed)}`);
    };

    return (
        <div className="max-w-3xl mx-auto px-6 py-10 space-y-6">
            {/* Header */}
            <div className="text-center space-y-2">
                <h1 className="text-3xl font-extrabold text-slate-900">
                    {activeTab === "prescription" ? t("photo.rxTitle") : t("photo.medTitle")}
                </h1>
                <p className="text-sm text-slate-600 max-w-xl mx-auto">
                    {activeTab === "prescription" ? t("photo.rxSubtitle") : t("photo.medSubtitle")}
                </p>
            </div>

            {/* Mode Switcher */}
            <div className="flex justify-center">
                <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                    <button
                        type="button"
                        onClick={() => setSearchParams({})}
                        className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                            activeTab === "medicine"
                                ? "bg-white text-emerald-700 shadow-sm"
                                : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                        {t("photo.tabMedicine")}
                    </button>
                    <button
                        type="button"
                        onClick={() => setSearchParams({ tab: "prescription" })}
                        className={`px-4 py-2 rounded-lg text-sm font-semibold transition ${
                            activeTab === "prescription"
                                ? "bg-white text-emerald-700 shadow-sm"
                                : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                        {t("photo.tabPrescription")}
                    </button>
                </div>
            </div>

            {activeTab === "medicine" ? (
                <>
                    {/* Hidden File Inputs */}
            <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleFileSelect(e.target.files?.[0])}
                className="hidden"
            />
            <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                onChange={(e) => handleFileSelect(e.target.files?.[0])}
                className="hidden"
            />

            {/* Main Upload / Preview Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
                {!previewUrl ? (
                    <div
                        onDragOver={(e) => {
                            e.preventDefault();
                            setIsDragging(true);
                        }}
                        onDragLeave={() => setIsDragging(false)}
                        onDrop={handleDrop}
                        onClick={() => fileInputRef.current?.click()}
                        className={`cursor-pointer border-2 border-dashed rounded-2xl p-10 text-center transition ${
                            isDragging
                                ? "border-emerald-500 bg-emerald-50/70"
                                : "border-slate-300 hover:border-emerald-400 hover:bg-slate-50/70"
                        }`}
                    >
                        <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                            <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                        </div>
                        <p className="text-base font-semibold text-slate-800">
                            {t("photo.dropMed")}
                        </p>
                        <p className="text-xs text-slate-500 mt-1">
                            {t("photo.medFormats")}
                        </p>

                        <div
                            className="mt-6 flex flex-wrap items-center justify-center gap-3"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <button
                                type="button"
                                onClick={() => fileInputRef.current?.click()}
                                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition shadow-sm"
                            >
                                {t("photo.chooseImage")}
                            </button>
                            <button
                                type="button"
                                onClick={() => cameraInputRef.current?.click()}
                                className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold transition flex items-center gap-2"
                            >
                                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z" />
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z" />
                                </svg>
                                {t("photo.takePhoto")}
                            </button>
                        </div>
                    </div>
                ) : (
                    <div className="space-y-4">
                        {/* Image Preview with Corner-Bracket Scanner Overlay */}
                        <div className="relative rounded-3xl overflow-hidden border border-slate-200 bg-gradient-to-b from-[#eef7ea] to-white flex items-center justify-center min-h-[260px] max-h-80 p-6">
                            {/* Green Corner Brackets */}
                            <span className="pointer-events-none absolute top-4 left-4 w-8 h-8 border-t-4 border-l-4 border-[#65d01e] rounded-tl-2xl" />
                            <span className="pointer-events-none absolute top-4 right-4 w-8 h-8 border-t-4 border-r-4 border-[#65d01e] rounded-tr-2xl" />
                            <span className="pointer-events-none absolute bottom-4 left-4 w-8 h-8 border-b-4 border-l-4 border-[#65d01e] rounded-bl-2xl" />
                            <span className="pointer-events-none absolute bottom-4 right-4 w-8 h-8 border-b-4 border-r-4 border-[#65d01e] rounded-br-2xl" />

                            <img
                                src={previewUrl}
                                alt="Selected medicine preview"
                                className={`max-h-64 w-auto object-contain rounded-xl transition duration-300 ${
                                    loading ? "opacity-60" : ""
                                }`}
                            />

                            {loading && (
                                <div className="absolute inset-0 flex flex-col items-center justify-center">
                                    {/* Laser Scan Line */}
                                    <div className="w-4/5 h-1 bg-[#65d01e] shadow-[0_0_16px_#65d01e] rounded-full animate-pulse mb-4" />
                                    <div className="px-4 py-1.5 rounded-full bg-[#65d01e] text-[#0f172a] text-xs font-bold shadow-lg flex items-center gap-2">
                                        <span className="w-3.5 h-3.5 rounded-full border-2 border-[#0f172a]/30 border-t-[#0f172a] animate-spin" />
                                        {t("photo.identifying")}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* File Metadata + Actions */}
                        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                            <div className="text-xs text-slate-500">
                                <span className="font-semibold text-slate-700">{selectedFile?.name}</span>{" "}
                                ({selectedFile ? (selectedFile.size / 1024).toFixed(0) : 0} KB)
                            </div>

                            <div className="flex items-center gap-2.5">
                                <button
                                    type="button"
                                    disabled={loading}
                                    onClick={handleClear}
                                    className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium disabled:opacity-50 transition"
                                >
                                    {t("photo.changePhoto")}
                                </button>
                                <button
                                    type="button"
                                    disabled={loading}
                                    onClick={handleSubmit}
                                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm disabled:opacity-60 transition flex items-center gap-2"
                                >
                                    {loading ? (
                                        <>
                                            <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                                            {t("photo.identifying")}
                                        </>
                                    ) : (
                                        t("photo.identifyBtn")
                                    )}
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>

            {/* Failure State + Fallback Search Bar */}
            {errorState && (
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 space-y-3">
                    <div>
                        <h2 className="text-sm font-bold text-amber-900">{errorState.title}</h2>
                        <p className="text-xs text-amber-800 mt-1">{errorState.detail}</p>
                    </div>

                    <form onSubmit={handleFallbackSearch} className="flex flex-col sm:flex-row gap-2.5">
                        <input
                            type="text"
                            value={fallbackQuery}
                            onChange={(e) => setFallbackQuery(e.target.value)}
                            placeholder="Type medicine name (e.g., Paracetamol, Dolo 650)..."
                            className="flex-1 min-w-0 px-4 py-2.5 rounded-xl bg-white border border-amber-300 text-sm text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                        <button
                            type="submit"
                            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition"
                        >
                            Search by Name
                        </button>
                    </form>
                </div>
            )}
                </>
            ) : (
                /* Separate Prescription Upload Zone */
                <div className="space-y-6">
                    <input
                        ref={rxFileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleRxFileSelect(e.target.files?.[0])}
                        className="hidden"
                    />
                    <input
                        ref={rxCameraInputRef}
                        type="file"
                        accept="image/*"
                        capture="environment"
                        onChange={(e) => handleRxFileSelect(e.target.files?.[0])}
                        className="hidden"
                    />

                    <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
                        {!rxPreviewUrl ? (
                            <div
                                onDragOver={(e) => {
                                    e.preventDefault();
                                    setRxDragging(true);
                                }}
                                onDragLeave={() => setRxDragging(false)}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    setRxDragging(false);
                                    handleRxFileSelect(e.dataTransfer.files?.[0]);
                                }}
                                onClick={() => rxFileInputRef.current?.click()}
                                className={`cursor-pointer border-2 border-dashed rounded-2xl p-10 text-center transition ${
                                    rxDragging
                                        ? "border-emerald-500 bg-emerald-50/70"
                                        : "border-slate-300 hover:border-emerald-400 hover:bg-slate-50/70"
                                }`}
                            >
                                <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                                    <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                                    </svg>
                                </div>
                                <p className="text-base font-semibold text-slate-800">
                                    {t("photo.dropRx")}
                                </p>
                                <p className="text-xs text-slate-500 mt-1">
                                    {t("photo.rxFormats")}
                                </p>
                                <div
                                    className="mt-6 flex flex-wrap items-center justify-center gap-3"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <button
                                        type="button"
                                        onClick={() => rxFileInputRef.current?.click()}
                                        className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition shadow-sm"
                                    >
                                        {t("photo.uploadRx")}
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => rxCameraInputRef.current?.click()}
                                        className="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-800 text-sm font-semibold transition"
                                    >
                                        {t("photo.takePhoto")}
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900/5 flex items-center justify-center max-h-80">
                                    <img
                                        src={rxPreviewUrl}
                                        alt="Prescription preview"
                                        className={`max-h-80 w-auto object-contain transition duration-300 ${
                                            rxLoading ? "opacity-50 blur-[1px]" : ""
                                        }`}
                                    />
                                    {rxLoading && (
                                        <div className="absolute inset-0 bg-slate-900/45 backdrop-blur-[2px] flex flex-col items-center justify-center text-white p-6 text-center">
                                            <div className="w-12 h-12 rounded-full border-4 border-emerald-400/30 border-t-emerald-400 animate-spin mb-3" />
                                            <p className="text-base font-bold tracking-wide">
                                                {t("photo.readingRx")}
                                            </p>
                                            <p className="text-xs text-slate-200 mt-1">
                                                Extracting medicines and checking pharmacy stock in parallel
                                            </p>
                                        </div>
                                    )}
                                </div>

                                <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                                    <div className="text-xs text-slate-500">
                                        <span className="font-semibold text-slate-700">{rxFile?.name}</span>{" "}
                                        ({rxFile ? (rxFile.size / 1024).toFixed(0) : 0} KB)
                                    </div>
                                    <div className="flex items-center gap-2.5">
                                        <button
                                            type="button"
                                            disabled={rxLoading}
                                            onClick={handleRxClear}
                                            className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-medium disabled:opacity-50 transition"
                                        >
                                            {t("photo.changePhoto")}
                                        </button>
                                        <button
                                            type="button"
                                            disabled={rxLoading}
                                            onClick={handleRxSubmit}
                                            className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm disabled:opacity-60 transition flex items-center gap-2"
                                        >
                                            {rxLoading ? (
                                                <>
                                                    <span className="w-4 h-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
                                                    {t("photo.readingRx")}
                                                </>
                                            ) : (
                                                t("photo.scanRxBtn")
                                            )}
                                        </button>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>

                    {rxError && (
                        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                            {rxError}
                        </div>
                    )}

                    {/* Prescription Scan Results */}
                    {rxResults && (
                        <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <div>
                                    <h2 className="text-lg font-bold text-slate-900">
                                        Medicines Found ({rxResults.total_extracted || 0})
                                    </h2>
                                    <p className="text-xs text-slate-500">
                                        {rxResults.message || "Checked live pharmacy stock for each extracted medicine."}
                                    </p>
                                </div>

                                {(rxResults.results || []).some((r) => r.found_in_db && r.medicine?._id) && (
                                    <button
                                        type="button"
                                        disabled={bulkAdding}
                                        onClick={handleBulkAddToCabinet}
                                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm disabled:opacity-60 transition"
                                    >
                                        {bulkAdding ? "Adding..." : "+ Add all to cabinet"}
                                    </button>
                                )}
                            </div>

                            {bulkMessage && (
                                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm flex items-center justify-between">
                                    <span>{bulkMessage}</span>
                                    <Link to="/patient/dashboard" className="font-semibold underline">
                                        Go to Cabinet →
                                    </Link>
                                </div>
                            )}

                            {(rxResults.results || []).length === 0 ? (
                                <p className="text-sm text-slate-500">
                                    No medicines could be extracted from this prescription.
                                </p>
                            ) : (
                                <div className="space-y-3">
                                    {rxResults.results.map((item, idx) => {
                                        const isAvailable = item.availability_status === "in_stock";
                                        const nearestPharmacy = item.pharmacies?.[0];
                                        return (
                                            <div
                                                key={`${item.requested_name}-${idx}`}
                                                className="border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4"
                                            >
                                                <div className="space-y-1">
                                                    <div className="flex flex-wrap items-center gap-2">
                                                        <span className="font-bold text-slate-900">
                                                            {item.medicine?.name || item.requested_name}
                                                        </span>
                                                        {item.medicine?.strength && (
                                                            <span className="text-xs font-semibold text-emerald-700">
                                                                {item.medicine.strength}
                                                            </span>
                                                        )}
                                                        <span
                                                            className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                                                isAvailable
                                                                    ? "bg-emerald-100 text-emerald-800"
                                                                    : item.availability_status === "out_of_stock"
                                                                    ? "bg-red-100 text-red-700"
                                                                    : "bg-slate-100 text-slate-600"
                                                            }`}
                                                        >
                                                            {isAvailable
                                                                ? "Available"
                                                                : item.availability_status === "out_of_stock"
                                                                ? "Not Available"
                                                                : "Not in Catalog"}
                                                        </span>
                                                    </div>

                                                    {nearestPharmacy ? (
                                                        <p className="text-xs text-slate-600">
                                                            Nearest stock: <strong>{nearestPharmacy.name}</strong>
                                                            {nearestPharmacy.city ? ` (${nearestPharmacy.city})` : ""}
                                                            {nearestPharmacy.price != null ? ` · ₹${nearestPharmacy.price}` : ""}
                                                            {` · ${nearestPharmacy.quantity_in_stock} in stock`}
                                                        </p>
                                                    ) : (
                                                        <p className="text-xs text-slate-500">
                                                            {item.found_in_db
                                                                ? "Currently out of stock at nearby pharmacies."
                                                                : `Extracted "${item.requested_name}" — not matched in MediFind catalog yet.`}
                                                        </p>
                                                    )}
                                                </div>

                                                {item.found_in_db && item.medicine?._id && (
                                                    <div className="flex items-center gap-2">
                                                        <Link
                                                            to={`/medicines/${item.medicine._id}`}
                                                            className="px-3 py-1.5 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                                                        >
                                                            Details
                                                        </Link>
                                                        <Link
                                                            to={`/medicines/${item.medicine._id}/availability`}
                                                            className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                                                        >
                                                            View Map
                                                        </Link>
                                                    </div>
                                                )}
                                            </div>
                                        );
                                    })}
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
    checkDrugInteractions,
    explainMedicineSimply,
    getMedicineInfo
} from "../services/medicineService";
import { addPatientMedicine } from "../services/patientService";

const formatClinicalPoints = (rawText) => {
    if (!rawText || typeof rawText !== "string") return [];
    const cleaned = rawText
        .replace(/^(INDICATIONS AND USAGE|DOSAGE AND ADMINISTRATION|WARNINGS AND PRECAUTIONS|WARNINGS|STORAGE AND HANDLING|HOW SUPPLIED)[:\s-]*/i, "")
        .replace(/\s+/g, " ")
        .trim();
    if (!cleaned) return [];

    // Split on explicit bullet symbols or numbered section breaks, then sentence boundaries
    const rawSegments = cleaned
        .split(/(?:•|▪|\u2022|\(\d+\)|(?<=[.!?])\s+(?=[A-Z0-9]))/)
        .map((s) => s.replace(/^[\d.)\-–\s]+/, "").trim())
        .filter((s) => s.length > 8);

    // Deduplicate and cap individual point length for readability
    const unique = [];
    for (const seg of rawSegments) {
        if (!unique.includes(seg)) {
            unique.push(seg.length > 260 ? `${seg.slice(0, 257)}...` : seg);
        }
    }
    return unique.length > 0 ? unique : [cleaned];
};

function ClinicalBulletCard({ title, rawText, fallback, accent = "emerald" }) {
    const [expanded, setExpanded] = useState(false);
    const points = formatClinicalPoints(rawText);
    const hasMore = points.length > 4;
    const visiblePoints = expanded ? points : points.slice(0, 4);

    const dotColor =
        accent === "amber"
            ? "bg-amber-500"
            : accent === "slate"
            ? "bg-slate-400"
            : "bg-emerald-500";

    return (
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between gap-2 mb-3">
                <h2 className="font-bold text-slate-800">{title}</h2>
                {hasMore && (
                    <button
                        type="button"
                        onClick={() => setExpanded((v) => !v)}
                        className="text-xs font-semibold text-emerald-700 hover:underline shrink-0"
                    >
                        {expanded ? "Show less" : `Show all (${points.length})`}
                    </button>
                )}
            </div>
            {visiblePoints.length > 0 ? (
                <ul className="space-y-2 text-sm text-slate-600">
                    {visiblePoints.map((pt, idx) => (
                        <li key={idx} className="flex items-start gap-2.5 leading-relaxed">
                            <span className={`w-1.5 h-1.5 rounded-full ${dotColor} mt-2 shrink-0`} />
                            <span>{pt}</span>
                        </li>
                    ))}
                </ul>
            ) : (
                <p className="text-sm text-slate-600">{fallback}</p>
            )}
        </div>
    );
}

export default function MedicineInfo() {
    const { t, i18n } = useTranslation();
    const { id } = useParams();
    const navigate = useNavigate();
    const location = useLocation();
    const preloadedAvailability = location.state?.availability || null;
    const identifiedFromPhoto = location.state?.identified || null;

    const [medicine, setMedicine] = useState(null);
    const [clinicalInfo, setClinicalInfo] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // "Explain simply" toggle state
    const [simpleMode, setSimpleMode] = useState(false);
    const [simpleData, setSimpleData] = useState(null);
    const [simpleLoading, setSimpleLoading] = useState(false);
    const [simpleError, setSimpleError] = useState("");

    // "Add to my cabinet" modal state
    const [showCabinetModal, setShowCabinetModal] = useState(false);
    const [cabinetForm, setCabinetForm] = useState({
        type: "scheduled",
        quantity_remaining: 10,
        morning_time: "08:00",
        evening_time: "20:00",
        notes: ""
    });
    const [cabinetMsg, setCabinetMsg] = useState("");

    // "Check interactions" modal state
    const [showInteractionModal, setShowInteractionModal] = useState(false);
    const [otherDrug, setOtherDrug] = useState("");
    const [interactionResult, setInteractionResult] = useState(null);
    const [interactionLoading, setInteractionLoading] = useState(false);

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            setError("");
            try {
                const data = await getMedicineInfo(id);
                setMedicine(data.medicine);
                setClinicalInfo(data.clinical_info);
            } catch (err) {
                setError(err.response?.data?.message || "Failed to load medicine details.");
            } finally {
                setLoading(false);
            }
        };
        load();
    }, [id]);

    const handleToggleSimple = async () => {
        const next = !simpleMode;
        setSimpleMode(next);
        setSimpleError("");

        if (next && !simpleData) {
            setSimpleLoading(true);
            try {
                const res = await explainMedicineSimply(id, i18n.language);
                setSimpleData(res.simple_explanation);
            } catch {
                setSimpleError("Could not generate plain-language summary right now. Please try again.");
                setSimpleMode(false);
            } finally {
                setSimpleLoading(false);
            }
        }
    };

    const handleOpenCabinet = () => {
        const token = localStorage.getItem("token");
        const role = localStorage.getItem("role");
        if (!token || role !== "patient") {
            navigate("/patient/login");
            return;
        }
        setCabinetMsg("");
        setShowCabinetModal(true);
    };

    const handleAddToCabinet = async (e) => {
        e.preventDefault();
        setCabinetMsg("");
        try {
            await addPatientMedicine({
                medicine_id: id,
                type: cabinetForm.type,
                quantity_remaining: Number(cabinetForm.quantity_remaining),
                morning_time: cabinetForm.type === "scheduled" ? cabinetForm.morning_time : null,
                evening_time: cabinetForm.type === "scheduled" ? cabinetForm.evening_time : null,
                notes: cabinetForm.notes || null
            });
            setCabinetMsg("Added to your cabinet!");
            setTimeout(() => setShowCabinetModal(false), 1000);
        } catch (err) {
            setCabinetMsg(err.response?.data?.message || "Failed to add to cabinet.");
        }
    };

    const handleCheckInteractions = async (e) => {
        e.preventDefault();
        if (!otherDrug.trim() || !medicine) return;
        setInteractionLoading(true);
        setInteractionResult(null);
        try {
            const res = await checkDrugInteractions([medicine.name, otherDrug.trim()]);
            setInteractionResult(res);
        } catch {
            setInteractionResult({ message: "Failed to check interactions." });
        } finally {
            setInteractionLoading(false);
        }
    };

    if (loading) {
        return (
            <div className="max-w-4xl mx-auto px-6 py-10 animate-pulse space-y-4">
                <div className="h-8 bg-slate-200 rounded w-1/3" />
                <div className="h-4 bg-slate-200 rounded w-1/4" />
                <div className="h-40 bg-slate-200 rounded-2xl" />
            </div>
        );
    }

    if (error && !medicine) {
        return (
            <div className="max-w-4xl mx-auto px-6 py-10">
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700">{error}</div>
            </div>
        );
    }

    const pregnancyText =
        clinicalInfo?.pregnancy_or_breastfeeding?.pregnancy_caution ||
        clinicalInfo?.pregnancy_or_breastfeeding?.nursing_caution;

    return (
        <div className="max-w-4xl mx-auto px-6 py-10 space-y-6">
            {identifiedFromPhoto && (
                <div className="bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-sm text-emerald-900">
                        <span className="font-bold">Identified from photo:</span>{" "}
                        {identifiedFromPhoto.name}
                        {preloadedAvailability && (
                            <span className="ml-2 text-emerald-700 font-medium">
                                · {preloadedAvailability.count} pharmacies found within{" "}
                                {preloadedAvailability.location?.radius_km || 5} km
                            </span>
                        )}
                    </div>
                    <button
                        onClick={() => navigate(`/medicines/${id}/availability`)}
                        className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                    >
                        View Live Map →
                    </button>
                </div>
            )}

            {/* Header Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-4">
                    <div>
                        <h1 className="text-3xl font-extrabold text-slate-900">
                            {medicine.name}{" "}
                            {medicine.strength && (
                                <span className="text-lg font-semibold text-emerald-600">
                                    {medicine.strength}
                                </span>
                            )}
                        </h1>
                        <p className="mt-1 text-sm text-slate-500">
                            {t("medicine.generic")}: <strong>{medicine.generic_name || "N/A"}</strong> ·{" "}
                            {medicine.dosage_form} · {medicine.manufacturer || "Unknown manufacturer"}
                        </p>
                    </div>

                    {/* Explain Simply Toggle */}
                    <button
                        onClick={handleToggleSimple}
                        className={`px-4 py-2 rounded-xl text-sm font-semibold border transition ${
                            simpleMode
                                ? "bg-emerald-600 text-white border-emerald-600"
                                : "bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100"
                        }`}
                    >
                        {simpleLoading ? "..." : simpleMode ? t("medicine.standardView") : t("medicine.explainSimply")}
                    </button>
                </div>

                {/* Badges */}
                <div className="mt-4 flex flex-wrap gap-2">
                    <span className="text-xs font-semibold px-3 py-1 rounded-full bg-emerald-50 text-emerald-700">
                        {medicine.category}
                    </span>
                    <span
                        className={`text-xs font-semibold px-3 py-1 rounded-full ${
                            medicine.prescription_required
                                ? "bg-amber-50 text-amber-700"
                                : "bg-sky-50 text-sky-700"
                        }`}
                    >
                        {medicine.prescription_required ? t("medicine.rxRequired") : t("medicine.otc")}
                    </span>
                    <span className="text-xs font-semibold px-3 py-1 rounded-full bg-purple-50 text-purple-700">
                        {simpleMode && simpleData?.pregnancy_safety ? simpleData.pregnancy_safety : pregnancyText ? t("medicine.pregnancyCaution") : t("medicine.pregnancyNotListed")}
                    </span>
                </div>

                {/* Action Buttons */}
                <div className="mt-6 flex flex-wrap gap-3">
                    <button
                        onClick={() => navigate(`/medicines/${id}/availability`)}
                        className="px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
                    >
                        {t("medicine.checkAvailability")}
                    </button>
                    <button
                        onClick={handleOpenCabinet}
                        className="px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800"
                    >
                        {t("medicine.addToCabinet")}
                    </button>
                    <button
                        onClick={() => {
                            setInteractionResult(null);
                            setOtherDrug("");
                            setShowInteractionModal(true);
                        }}
                        className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 text-sm font-semibold hover:bg-slate-50"
                    >
                        {t("medicine.checkInteractions")}
                    </button>
                </div>
            </div>

            {/* Inline Explain Simply Error (non-blocking) */}
            {simpleError && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium">
                    {simpleError}
                </div>
            )}

            {/* Clinical Info / Simple Mode Content */}
            {simpleMode && simpleData ? (
                <div className="space-y-4">
                    <div className="bg-white border border-slate-200 rounded-2xl p-5">
                        <h2 className="font-bold text-slate-800 mb-1">{t("medicine.whatItTreats")}</h2>
                        <p className="text-sm text-slate-600">{simpleData.what_it_treats}</p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-2xl p-5">
                        <h2 className="font-bold text-slate-800 mb-1">{t("medicine.howToTake")}</h2>
                        <p className="text-sm text-slate-600">{simpleData.how_to_take}</p>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-2xl p-5">
                        <h2 className="font-bold text-slate-800 mb-3">{t("medicine.sideEffects")}</h2>
                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                            <div>
                                <div className="font-semibold text-emerald-700 mb-1">{t("medicine.common")}</div>
                                <ul className="list-disc list-inside text-slate-600">
                                    {simpleData.side_effects?.common?.map((s, i) => <li key={i}>{s}</li>)}
                                </ul>
                            </div>
                            <div>
                                <div className="font-semibold text-amber-700 mb-1">{t("medicine.serious")}</div>
                                <ul className="list-disc list-inside text-slate-600">
                                    {simpleData.side_effects?.serious?.map((s, i) => <li key={i}>{s}</li>)}
                                </ul>
                            </div>
                            <div>
                                <div className="font-semibold text-slate-700 mb-1">{t("medicine.rare")}</div>
                                <ul className="list-disc list-inside text-slate-600">
                                    {simpleData.side_effects?.rare?.map((s, i) => <li key={i}>{s}</li>)}
                                </ul>
                            </div>
                        </div>
                    </div>
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap gap-2 items-center">
                        <span className="font-bold text-slate-800 mr-2">{t("medicine.foodWarnings")}:</span>
                        {simpleData.food_warnings?.map((w, i) => (
                            <span key={i} className="text-xs px-3 py-1 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                                {w}
                            </span>
                        ))}
                    </div>
                    <div className="bg-white border border-slate-200 rounded-2xl p-5 text-sm text-slate-600">
                        <strong className="text-slate-800">{t("medicine.storage")}:</strong> {simpleData.storage_tip}
                    </div>
                </div>
            ) : (
                <div className="space-y-4">
                    <ClinicalBulletCard
                        title="Purpose / What It Treats"
                        rawText={clinicalInfo?.purpose}
                        fallback="See doctor or pharmacist for full indications."
                        accent="emerald"
                    />
                    <ClinicalBulletCard
                        title="Dosage Instructions"
                        rawText={clinicalInfo?.dosage}
                        fallback="Follow your doctor's prescription."
                        accent="emerald"
                    />
                    <ClinicalBulletCard
                        title="Warnings & Precautions"
                        rawText={clinicalInfo?.warnings}
                        fallback="No FDA warnings listed."
                        accent="amber"
                    />
                    <ClinicalBulletCard
                        title="Storage & Handling"
                        rawText={clinicalInfo?.storage_and_handling}
                        fallback="Store in a cool, dry place away from direct sunlight."
                        accent="slate"
                    />
                </div>
            )}

            {/* Add to Cabinet Modal */}
            {showCabinetModal && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
                    <form onSubmit={handleAddToCabinet} className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
                        <h2 className="text-lg font-bold text-slate-900">Add {medicine.name} to Cabinet</h2>
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Type</label>
                            <select
                                value={cabinetForm.type}
                                onChange={(e) => setCabinetForm({ ...cabinetForm, type: e.target.value })}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                            >
                                <option value="scheduled">Scheduled (Daily timetable)</option>
                                <option value="saved">Saved (For reference)</option>
                            </select>
                        </div>
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Quantity Remaining</label>
                            <input
                                type="number"
                                min="0"
                                value={cabinetForm.quantity_remaining}
                                onChange={(e) => setCabinetForm({ ...cabinetForm, quantity_remaining: e.target.value })}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                            />
                        </div>
                        {cabinetForm.type === "scheduled" && (
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1">Morning Time</label>
                                    <input
                                        type="time"
                                        value={cabinetForm.morning_time}
                                        onChange={(e) => setCabinetForm({ ...cabinetForm, morning_time: e.target.value })}
                                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-600 mb-1">Evening Time</label>
                                    <input
                                        type="time"
                                        value={cabinetForm.evening_time}
                                        onChange={(e) => setCabinetForm({ ...cabinetForm, evening_time: e.target.value })}
                                        className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                                    />
                                </div>
                            </div>
                        )}
                        <div>
                            <label className="block text-xs font-semibold text-slate-600 mb-1">Notes</label>
                            <input
                                type="text"
                                placeholder="e.g., After food"
                                value={cabinetForm.notes}
                                onChange={(e) => setCabinetForm({ ...cabinetForm, notes: e.target.value })}
                                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
                            />
                        </div>
                        {cabinetMsg && <p className="text-sm font-medium text-emerald-600">{cabinetMsg}</p>}
                        <div className="flex justify-end gap-2 pt-2">
                            <button type="button" onClick={() => setShowCabinetModal(false)} className="px-4 py-2 text-sm text-slate-600">
                                Cancel
                            </button>
                            <button type="submit" className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold">
                                Save
                            </button>
                        </div>
                    </form>
                </div>
            )}

            {/* Check Interactions Modal */}
            {showInteractionModal && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
                        <h2 className="text-lg font-bold text-slate-900">Check Interactions with {medicine.name}</h2>
                        <form onSubmit={handleCheckInteractions} className="flex flex-col sm:flex-row gap-2">
                            <input
                                type="text"
                                value={otherDrug}
                                onChange={(e) => setOtherDrug(e.target.value)}
                                placeholder="Enter second medicine (e.g., ibuprofen, warfarin)"
                                className="flex-1 min-w-0 border border-slate-300 rounded-lg px-3 py-2 text-sm"
                            />
                            <button type="submit" className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-sm font-semibold shrink-0">
                                {interactionLoading ? "Checking..." : "Check"}
                            </button>
                        </form>

                        {interactionResult && (
                            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm space-y-2">
                                {interactionResult.interactions?.length > 0 ? (
                                    interactionResult.interactions.map((item, idx) => (
                                        <div key={idx}>
                                            <span className="inline-block px-2 py-0.5 rounded text-xs font-bold uppercase bg-red-100 text-red-700 mr-2">
                                                {item.severity}
                                            </span>
                                            <p className="mt-1 text-slate-700">{item.description}</p>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-emerald-700 font-medium">{interactionResult.message || "No interactions found"}</p>
                                )}
                            </div>
                        )}

                        <div className="flex justify-end">
                            <button onClick={() => setShowInteractionModal(false)} className="px-4 py-2 text-sm text-slate-600">
                                Close
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
}
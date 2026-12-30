import { useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { planPrescriptionPickup, symptomCheck } from "../services/medicineService";
import { getReorderAdvisor } from "../services/pharmacyService";

export default function AIAssistantDrawer() {
    const { role } = useAuth();
    const isPharmacist = role === "pharmacist";

    const [open, setOpen] = useState(false);
    const [tab, setTab] = useState(isPharmacist ? "advisor" : "symptoms");

    // Symptom Triage state
    const [symptoms, setSymptoms] = useState("");
    const [symptomLoading, setSymptomLoading] = useState(false);
    const [symptomResult, setSymptomResult] = useState(null);
    const [symptomError, setSymptomError] = useState("");

    // Prescription Pickup Planner state
    const [planFile, setPlanFile] = useState(null);
    const [planLoading, setPlanLoading] = useState(false);
    const [planResult, setPlanResult] = useState(null);
    const [planError, setPlanError] = useState("");

    // Pharmacist Reorder Advisor state
    const [advisorLoading, setAdvisorLoading] = useState(false);
    const [advisorResult, setAdvisorResult] = useState(null);
    const [advisorError, setAdvisorError] = useState("");

    const handleSymptomSubmit = async (e) => {
        e.preventDefault();
        if (!symptoms.trim()) return;
        setSymptomLoading(true);
        setSymptomError("");
        setSymptomResult(null);
        try {
            const data = await symptomCheck(symptoms.trim());
            setSymptomResult(data);
        } catch (err) {
            setSymptomError(err.response?.data?.message || "Could not analyze symptoms right now.");
        } finally {
            setSymptomLoading(false);
        }
    };

    const handlePlanSubmit = async (e) => {
        e.preventDefault();
        if (!planFile) return;
        setPlanLoading(true);
        setPlanError("");
        setPlanResult(null);
        try {
            const coords = await new Promise((resolve) => {
                if (!navigator.geolocation) return resolve({ lat: 23.02, lng: 72.57 });
                navigator.geolocation.getCurrentPosition(
                    (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
                    () => resolve({ lat: 23.02, lng: 72.57 }),
                    { timeout: 1500 }
                );
            });
            const data = await planPrescriptionPickup(planFile, coords.lat, coords.lng, 15);
            setPlanResult(data);
        } catch (err) {
            setPlanError(err.response?.data?.message || "Could not generate pickup plan.");
        } finally {
            setPlanLoading(false);
        }
    };

    const handleRunAdvisor = async () => {
        setAdvisorLoading(true);
        setAdvisorError("");
        try {
            const data = await getReorderAdvisor();
            setAdvisorResult(data);
        } catch (err) {
            setAdvisorError(err.response?.data?.message || "Could not load reorder advisor.");
        } finally {
            setAdvisorLoading(false);
        }
    };

    const handleDownloadReorderCsv = () => {
        if (!advisorResult) return;
        const rows = [["Category", "Medicine", "Strength", "Current Stock", "Threshold / Searches"]];

        for (const item of advisorResult.urgent_restock || []) {
            rows.push([
                "Urgent Restock",
                item.name,
                item.strength || "",
                item.quantity_in_stock,
                `Threshold: ${item.low_stock_threshold}`
            ]);
        }
        for (const item of advisorResult.new_demand_opportunities || []) {
            rows.push([
                "New Opportunity",
                item.name,
                item.strength || "",
                0,
                `${item.search_count} searches (${item.unmet_demand_count} unmet)`
            ]);
        }
        for (const item of advisorResult.expiring_soon || []) {
            rows.push([
                "Expiring Soon",
                item.name,
                "",
                item.quantity_in_stock,
                `Expires: ${new Date(item.expiry_date).toLocaleDateString()}`
            ]);
        }

        const csvContent = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "medifind_reorder_plan.csv";
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <>
            {/* Floating Launcher Button */}
            <button
                type="button"
                onClick={() => setOpen(true)}
                className="fixed bottom-5 right-5 z-40 px-4 py-3 rounded-full bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-bold shadow-lg flex items-center gap-2 transition"
            >
                <span>✨</span>
                <span>MediFind AI</span>
            </button>

            {/* Slide-Over Drawer */}
            {open && (
                <div className="fixed inset-0 z-50 flex justify-end bg-black/40 backdrop-blur-[1px]">
                    <div className="w-full max-w-md bg-white h-full shadow-2xl flex flex-col">
                        {/* Drawer Header */}
                        <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between bg-emerald-600 text-white">
                            <div>
                                <h2 className="font-bold text-base">✨ MediFind AI Copilot</h2>
                                <p className="text-xs text-emerald-100">
                                    Symptom triage, fewest-stops pickup &amp; reorder advisor
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setOpen(false)}
                                className="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-xs font-bold"
                            >
                                ✕
                            </button>
                        </div>

                        {/* Tabs */}
                        <div className="px-4 py-2.5 border-b border-slate-200 flex gap-2 bg-slate-50">
                            <button
                                type="button"
                                onClick={() => setTab("symptoms")}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                                    tab === "symptoms"
                                        ? "bg-white text-emerald-700 shadow-sm border border-slate-200"
                                        : "text-slate-600 hover:text-slate-900"
                                }`}
                            >
                                🩺 Symptoms
                            </button>
                            <button
                                type="button"
                                onClick={() => setTab("planner")}
                                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                                    tab === "planner"
                                        ? "bg-white text-emerald-700 shadow-sm border border-slate-200"
                                        : "text-slate-600 hover:text-slate-900"
                                }`}
                            >
                                🗺️ Pickup Plan
                            </button>
                            {isPharmacist && (
                                <button
                                    type="button"
                                    onClick={() => setTab("advisor")}
                                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                                        tab === "advisor"
                                            ? "bg-white text-emerald-700 shadow-sm border border-slate-200"
                                            : "text-slate-600 hover:text-slate-900"
                                    }`}
                                >
                                    📦 Reorder Advisor
                                </button>
                            )}
                        </div>

                        {/* Body */}
                        <div className="flex-1 overflow-y-auto p-5 space-y-4 text-sm">
                            {tab === "symptoms" && (
                                <>
                                    <form onSubmit={handleSymptomSubmit} className="space-y-3">
                                        <label className="block text-xs font-semibold text-slate-700">
                                            Describe your symptoms in plain language:
                                        </label>
                                        <textarea
                                            rows={3}
                                            value={symptoms}
                                            onChange={(e) => setSymptoms(e.target.value)}
                                            placeholder="e.g., I have high fever, body ache, and shivering since morning..."
                                            className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                        />
                                        <button
                                            type="submit"
                                            disabled={symptomLoading || !symptoms.trim()}
                                            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs disabled:opacity-60"
                                        >
                                            {symptomLoading ? "Analyzing symptoms..." : "Analyze Symptoms"}
                                        </button>
                                    </form>

                                    {symptomError && (
                                        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                                            {symptomError}
                                        </div>
                                    )}

                                    {symptomResult && (
                                        <div className="space-y-3">
                                            {symptomResult.ai_analysis?.advice && (
                                                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 space-y-1">
                                                    <p className="font-bold">AI Guidance</p>
                                                    <p>{symptomResult.ai_analysis.advice}</p>
                                                </div>
                                            )}

                                            {symptomResult.ai_analysis?.see_doctor_if && (
                                                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                                                    <p className="font-bold">⚠️ See a Doctor If</p>
                                                    <p>{symptomResult.ai_analysis.see_doctor_if}</p>
                                                </div>
                                            )}

                                            {symptomResult.recommended_medicines?.length > 0 && (
                                                <div className="space-y-2">
                                                    <p className="text-xs font-bold text-slate-700 uppercase">
                                                        Matched Medicines
                                                    </p>
                                                    {symptomResult.recommended_medicines.map((rec) => (
                                                        <div
                                                            key={rec._id}
                                                            className="p-3 rounded-xl border border-slate-200 flex items-center justify-between gap-2"
                                                        >
                                                            <div>
                                                                <p className="font-bold text-slate-900 text-xs">
                                                                    {rec.medicine_id?.name}
                                                                </p>
                                                                <p className="text-[11px] text-slate-500">
                                                                    For {rec.disease_id?.name}
                                                                </p>
                                                            </div>
                                                            {rec.medicine_id?._id && (
                                                                <Link
                                                                    to={`/medicines/${rec.medicine_id._id}/availability`}
                                                                    onClick={() => setOpen(false)}
                                                                    className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold"
                                                                >
                                                                    Find Stock
                                                                </Link>
                                                            )}
                                                        </div>
                                                    ))}
                                                </div>
                                            )}

                                            <p className="text-[11px] text-slate-400">
                                                {symptomResult.ai_analysis?.disclaimer}
                                            </p>
                                        </div>
                                    )}
                                </>
                            )}

                            {tab === "planner" && (
                                <>
                                    <form onSubmit={handlePlanSubmit} className="space-y-3">
                                        <p className="text-xs text-slate-600">
                                            Upload a prescription photo — the agent extracts medicines, checks drug interactions, and finds the <strong>fewest pharmacy stops</strong> near you.
                                        </p>
                                        <input
                                            type="file"
                                            accept="image/*"
                                            onChange={(e) => setPlanFile(e.target.files?.[0] || null)}
                                            className="w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-emerald-50 file:text-emerald-700 file:font-semibold"
                                        />
                                        <button
                                            type="submit"
                                            disabled={planLoading || !planFile}
                                            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs disabled:opacity-60"
                                        >
                                            {planLoading ? "Planning fewest stops..." : "Generate Pickup Plan"}
                                        </button>
                                    </form>

                                    {planError && (
                                        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                                            {planError}
                                        </div>
                                    )}

                                    {planResult && (
                                        <div className="space-y-3">
                                            {planResult.interactions?.length > 0 && (
                                                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 space-y-1">
                                                    <p className="font-bold">
                                                        ⚠️ {planResult.interactions_found} Drug Interaction(s) Detected
                                                    </p>
                                                    {planResult.interactions.map((i, idx) => (
                                                        <p key={idx}>
                                                            <strong>{i.pair?.join(" + ")}</strong> ({i.severity})
                                                        </p>
                                                    ))}
                                                </div>
                                            )}

                                            <div className="space-y-2">
                                                <p className="text-xs font-bold text-slate-700 uppercase">
                                                    Recommended Stops ({planResult.stops_needed || 0})
                                                </p>
                                                {(planResult.pickup_plan || []).map((stop, idx) => (
                                                    <div
                                                        key={stop.pharmacy_id}
                                                        className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/40 space-y-1.5"
                                                    >
                                                        <div className="flex items-center justify-between">
                                                            <span className="font-bold text-slate-900 text-xs">
                                                                Stop {idx + 1}: {stop.pharmacy_name}
                                                            </span>
                                                            {stop.distance_km != null && (
                                                                <span className="text-[11px] font-semibold text-emerald-700">
                                                                    {stop.distance_km} km
                                                                </span>
                                                            )}
                                                        </div>
                                                        <p className="text-[11px] text-slate-600">{stop.address}</p>
                                                        <div className="flex flex-wrap gap-1.5 pt-1">
                                                            {stop.medicines_to_pick_up?.map((m) => (
                                                                <span
                                                                    key={m.medicine_id}
                                                                    className="px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-[11px] font-semibold text-emerald-800"
                                                                >
                                                                    {m.name} (₹{m.price})
                                                                </span>
                                                            ))}
                                                        </div>
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}

                            {tab === "advisor" && isPharmacist && (
                                <>
                                    <div className="space-y-3">
                                        <p className="text-xs text-slate-600">
                                            Combines your low-stock inventory, 60-day expiring batches, and area SearchLog demand into a ready-to-download reorder summary.
                                        </p>
                                        <div className="flex gap-2">
                                            <button
                                                type="button"
                                                disabled={advisorLoading}
                                                onClick={handleRunAdvisor}
                                                className="flex-1 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-xs disabled:opacity-60"
                                            >
                                                {advisorLoading ? "Analyzing store..." : "Run Reorder Advisor"}
                                            </button>
                                            {advisorResult && (
                                                <button
                                                    type="button"
                                                    onClick={handleDownloadReorderCsv}
                                                    className="px-3 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold text-xs"
                                                >
                                                    ⬇ CSV
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    {advisorError && (
                                        <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs">
                                            {advisorError}
                                        </div>
                                    )}

                                    {advisorResult && (
                                        <div className="space-y-3">
                                            {advisorResult.ai_summary && (
                                                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-950 whitespace-pre-line">
                                                    {typeof advisorResult.ai_summary === "string"
                                                        ? advisorResult.ai_summary
                                                        : JSON.stringify(advisorResult.ai_summary, null, 2)}
                                                </div>
                                            )}

                                            <div className="grid grid-cols-3 gap-2 text-center text-xs">
                                                <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200">
                                                    <div className="font-extrabold text-amber-700 text-base">
                                                        {advisorResult.urgent_restock?.length || 0}
                                                    </div>
                                                    <div className="text-[11px] text-amber-800">Urgent</div>
                                                </div>
                                                <div className="p-2.5 rounded-xl bg-sky-50 border border-sky-200">
                                                    <div className="font-extrabold text-sky-700 text-base">
                                                        {advisorResult.new_demand_opportunities?.length || 0}
                                                    </div>
                                                    <div className="text-[11px] text-sky-800">New Demand</div>
                                                </div>
                                                <div className="p-2.5 rounded-xl bg-red-50 border border-red-200">
                                                    <div className="font-extrabold text-red-700 text-base">
                                                        {advisorResult.expiring_soon?.length || 0}
                                                    </div>
                                                    <div className="text-[11px] text-red-800">Expiring</div>
                                                </div>
                                            </div>
                                        </div>
                                    )}
                                </>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

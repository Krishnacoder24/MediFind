import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { searchDiseases } from "../services/medicineService";
import {
    addMedicalHistory,
    deleteMedicalHistory,
    getMedicalHistory,
    getRecommendedMedicines
} from "../services/patientService";

const SEVERITY_STYLES = {
    mild: "bg-emerald-100 text-emerald-800 border-emerald-200",
    moderate: "bg-amber-100 text-amber-800 border-amber-200",
    severe: "bg-red-100 text-red-700 border-red-200"
};

export default function MedicalHistory() {
    const { t } = useTranslation();
    const [history, setHistory] = useState([]);
    const [recommendations, setRecommendations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Add Condition form state
    const [diseaseQuery, setDiseaseQuery] = useState("");
    const [diseaseOptions, setDiseaseOptions] = useState([]);
    const [selectedDisease, setSelectedDisease] = useState(null);
    const [severity, setSeverity] = useState("moderate");
    const [diagnosedDate, setDiagnosedDate] = useState("");
    const [notes, setNotes] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [formMessage, setFormMessage] = useState("");

    const loadData = async () => {
        setLoading(true);
        setError("");
        try {
            const [histData, recData] = await Promise.all([
                getMedicalHistory(),
                getRecommendedMedicines()
            ]);
            setHistory(histData.history || []);
            setRecommendations(recData.recommendations || []);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load medical history.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    // Live disease search
    useEffect(() => {
        let active = true;
        const timer = setTimeout(async () => {
            try {
                const data = await searchDiseases(diseaseQuery.trim());
                if (active) setDiseaseOptions(data.diseases || []);
            } catch {
                if (active) setDiseaseOptions([]);
            }
        }, 200);
        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [diseaseQuery]);

    const handleAddCondition = async (e) => {
        e.preventDefault();
        setFormMessage("");
        setError("");

        if (!selectedDisease?._id) {
            setError("Please search and select a condition from the list.");
            return;
        }

        setSubmitting(true);
        try {
            await addMedicalHistory({
                disease_id: selectedDisease._id,
                severity,
                diagnosed_date: diagnosedDate || null,
                notes: notes.trim() || null
            });
            setSelectedDisease(null);
            setDiseaseQuery("");
            setDiagnosedDate("");
            setNotes("");
            setFormMessage("Condition added to your medical history.");
            await loadData();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to add condition.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleRemove = async (id) => {
        try {
            await deleteMedicalHistory(id);
            await loadData();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to remove condition.");
        }
    };

    return (
        <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900">{t("history.title")}</h1>
                    <p className="text-sm text-slate-500 mt-1">
                        {t("history.subtitle")}
                    </p>
                </div>
                <Link
                    to="/patient/dashboard"
                    className="px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition"
                >
                    {t("history.backDash")}
                </Link>
            </div>

            {error && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                    {error}
                </div>
            )}

            {formMessage && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
                    {formMessage}
                </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column: Add Condition Form */}
                <section className="lg:col-span-1 bg-white border border-slate-100 rounded-2xl p-6 shadow-[0_10px_28px_rgba(15,23,42,0.06)] space-y-4 h-fit">
                    <h2 className="text-lg font-bold text-slate-900">{t("history.addCondition")}</h2>

                    <form onSubmit={handleAddCondition} className="space-y-4">
                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                {t("history.searchDisease")}
                            </label>
                            <input
                                type="text"
                                value={diseaseQuery}
                                onChange={(e) => {
                                    setDiseaseQuery(e.target.value);
                                    setSelectedDisease(null);
                                }}
                                placeholder="e.g., Diabetes, Hypertension, Asthma..."
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />

                            {selectedDisease ? (
                                <div className="mt-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between text-xs">
                                    <span className="font-semibold text-emerald-900">
                                        Selected: {selectedDisease.name}
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setSelectedDisease(null)}
                                        className="text-emerald-700 hover:underline font-semibold"
                                    >
                                        Change
                                    </button>
                                </div>
                            ) : (
                                diseaseOptions.length > 0 && (
                                    <div className="mt-2 max-h-40 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                                        {diseaseOptions.slice(0, 8).map((d) => (
                                            <button
                                                key={d._id}
                                                type="button"
                                                onClick={() => {
                                                    setSelectedDisease(d);
                                                    setDiseaseQuery(d.name);
                                                }}
                                                className="w-full text-left px-3 py-2 text-xs hover:bg-emerald-50 transition flex items-center justify-between"
                                            >
                                                <span className="font-semibold text-slate-800">{d.name}</span>
                                                {d.category && (
                                                    <span className="text-[11px] text-slate-400">{d.category}</span>
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                )
                            )}
                        </div>

                        <div className="grid grid-cols-2 gap-3">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Severity
                                </label>
                                <select
                                    value={severity}
                                    onChange={(e) => setSeverity(e.target.value)}
                                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                >
                                    <option value="mild">Mild</option>
                                    <option value="moderate">Moderate</option>
                                    <option value="severe">Severe</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Diagnosed Date
                                </label>
                                <input
                                    type="date"
                                    value={diagnosedDate}
                                    onChange={(e) => setDiagnosedDate(e.target.value)}
                                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                            </div>
                        </div>

                        <div>
                            <label className="block text-xs font-semibold text-slate-700 mb-1">
                                Notes (Optional)
                            </label>
                            <input
                                type="text"
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="e.g., Managed with diet & medication"
                                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                            />
                        </div>

                        <button
                            type="submit"
                            disabled={submitting}
                            className="w-full py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm disabled:opacity-60 transition"
                        >
                            {submitting ? "Adding..." : "+ Add Condition"}
                        </button>
                    </form>
                </section>

                {/* Right Column: Current Conditions + Recommended Medicines */}
                <div className="lg:col-span-2 space-y-6">
                    {/* Current Conditions */}
                    <section className="bg-white border border-slate-100 rounded-2xl p-6 shadow-[0_10px_28px_rgba(15,23,42,0.06)] space-y-4">
                        <h2 className="text-lg font-bold text-slate-900">
                            {t("history.currentConditions")} ({history.length})
                        </h2>

                        {loading ? (
                            <div className="h-24 bg-slate-100 rounded-xl animate-pulse" />
                        ) : history.length === 0 ? (
                            <p className="text-sm text-slate-500">
                                No conditions recorded yet. Use the form to add a condition.
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {history.map((item) => {
                                    const disease = item.disease_id || {};
                                    const sev = item.severity || "mild";
                                    const badgeStyle = SEVERITY_STYLES[sev] || SEVERITY_STYLES.mild;
                                    return (
                                        <div
                                            key={item._id}
                                            className="border border-slate-200 rounded-xl p-4 flex flex-wrap items-start justify-between gap-3"
                                        >
                                            <div className="space-y-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <span className="font-bold text-slate-900">
                                                        {disease.name || "Unknown Condition"}
                                                    </span>
                                                    {item.severity && (
                                                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase border ${badgeStyle}`}>
                                                            {item.severity}
                                                        </span>
                                                    )}
                                                    {disease.category && (
                                                        <span className="text-xs text-slate-400">
                                                            · {disease.category}
                                                        </span>
                                                    )}
                                                </div>
                                                {item.diagnosed_date && (
                                                    <p className="text-xs text-slate-500">
                                                        Diagnosed: {new Date(item.diagnosed_date).toLocaleDateString()}
                                                    </p>
                                                )}
                                                {item.notes && (
                                                    <p className="text-xs text-slate-600">{item.notes}</p>
                                                )}
                                            </div>

                                            <button
                                                type="button"
                                                onClick={() => handleRemove(item._id)}
                                                className="px-3 py-1.5 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold transition"
                                            >
                                                {t("history.remove")}
                                            </button>
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    {/* Medicines for Your Conditions */}
                    <section className="bg-white border border-slate-100 rounded-2xl p-6 shadow-[0_10px_28px_rgba(15,23,42,0.06)] space-y-4">
                        <div>
                            <h2 className="text-lg font-bold text-slate-900">
                                {t("history.recommendedTitle")} ({recommendations.length})
                            </h2>
                            <p className="text-xs text-slate-500 mt-0.5">
                                Recommended treatments matched from your active conditions.
                            </p>
                        </div>

                        {loading ? (
                            <div className="h-24 bg-slate-100 rounded-xl animate-pulse" />
                        ) : recommendations.length === 0 ? (
                            <p className="text-sm text-slate-500">
                                Add a condition above to see recommended medicines here.
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {recommendations.map((rec) => {
                                    const med = rec.medicine_id || {};
                                    const dis = rec.disease_id || {};
                                    return (
                                        <div
                                            key={rec._id}
                                            className="border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4"
                                        >
                                            <div className="space-y-1">
                                                <div className="flex flex-wrap items-center gap-2">
                                                    <Link
                                                        to={`/medicines/${med._id}`}
                                                        className="font-bold text-slate-900 hover:text-emerald-600"
                                                    >
                                                        {med.name || "Unknown Medicine"}
                                                    </Link>
                                                    {med.strength && (
                                                        <span className="text-xs font-semibold text-emerald-700">
                                                            {med.strength}
                                                        </span>
                                                    )}
                                                    {dis.name && (
                                                        <span className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-slate-100 text-slate-700">
                                                            For: {dis.name}
                                                        </span>
                                                    )}
                                                    {med.prescription_required && (
                                                        <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-800">
                                                            Rx Required
                                                        </span>
                                                    )}
                                                </div>
                                                <p className="text-xs text-slate-500">
                                                    {med.generic_name || "N/A"} · {med.dosage_form || "Medicine"}
                                                </p>
                                            </div>

                                            {med._id && (
                                                <Link
                                                    to={`/medicines/${med._id}/availability`}
                                                    className="shrink-0 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                                                >
                                                    {t("history.findAvailability")}
                                                </Link>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>
                </div>
            </div>
        </div>
    );
}

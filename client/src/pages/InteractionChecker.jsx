import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { checkDrugInteractions } from "../services/medicineService";

const MAX_MEDICINES = 5;

const SEVERITY_BADGE = {
    major: "bg-red-100 text-red-700 border-red-200",
    moderate: "bg-amber-100 text-amber-800 border-amber-200",
    minor: "bg-sky-100 text-sky-800 border-sky-200"
};

export default function InteractionChecker() {
    const { t } = useTranslation();
    const [searchParams] = useSearchParams();
    const initialDrugs = (searchParams.get("drugs") || "")
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, MAX_MEDICINES);

    const [medicines, setMedicines] = useState(initialDrugs);
    const [inputValue, setInputValue] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [result, setResult] = useState(null);

    const handleAddMedicine = (e) => {
        if (e) e.preventDefault();
        setError("");
        const cleaned = inputValue.trim();
        if (!cleaned) return;

        if (medicines.length >= MAX_MEDICINES) {
            setError(`You can check up to ${MAX_MEDICINES} medicines at once.`);
            return;
        }
        if (medicines.some((m) => m.toLowerCase() === cleaned.toLowerCase())) {
            setError(`"${cleaned}" is already in the list.`);
            return;
        }

        setMedicines((prev) => [...prev, cleaned]);
        setInputValue("");
        setResult(null);
    };

    const handleRemoveMedicine = (name) => {
        setMedicines((prev) => prev.filter((m) => m !== name));
        setResult(null);
        setError("");
    };

    const handleCheck = async () => {
        setError("");
        if (medicines.length < 2) {
            setError("Please add at least 2 medicines to check interactions.");
            return;
        }

        setLoading(true);
        setResult(null);
        try {
            const data = await checkDrugInteractions(medicines);
            setResult(data);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to check drug interactions.");
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="max-w-4xl mx-auto px-6 py-10 space-y-6">
            {/* Header */}
            <div className="text-center space-y-2">
                <span className="inline-block px-3 py-1 text-xs font-semibold uppercase tracking-wide rounded-full bg-emerald-100 text-emerald-700">
                    {t("interactions.badge")}
                </span>
                <h1 className="text-3xl font-extrabold text-slate-900">
                    {t("interactions.title")}
                </h1>
                <p className="text-sm text-slate-600 max-w-xl mx-auto">
                    {t("interactions.subtitle")}
                </p>
            </div>

            {/* Input & Medicine Chips Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
                <form onSubmit={handleAddMedicine} className="flex flex-col sm:flex-row gap-3">
                    <input
                        type="text"
                        value={inputValue}
                        onChange={(e) => setInputValue(e.target.value)}
                        disabled={medicines.length >= MAX_MEDICINES}
                        placeholder={
                            medicines.length >= MAX_MEDICINES
                                ? `Maximum of ${MAX_MEDICINES} medicines reached`
                                : "Enter medicine name (e.g., Ibuprofen, Warfarin, Metformin)..."
                        }
                        className="flex-1 px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 disabled:bg-slate-100"
                    />
                    <button
                        type="submit"
                        disabled={medicines.length >= MAX_MEDICINES || !inputValue.trim()}
                        className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold disabled:opacity-50 transition"
                    >
                        {t("interactions.addBtn")} ({medicines.length}/{MAX_MEDICINES})
                    </button>
                </form>

                {/* Added Medicines Chips */}
                {medicines.length > 0 ? (
                    <div className="flex flex-wrap gap-2">
                        {medicines.map((med) => (
                            <span
                                key={med}
                                className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-50 border border-emerald-200 text-emerald-900 text-sm font-semibold"
                            >
                                {med}
                                <button
                                    type="button"
                                    onClick={() => handleRemoveMedicine(med)}
                                    className="text-emerald-700 hover:text-red-600 font-bold"
                                    aria-label={`Remove ${med}`}
                                >
                                    ×
                                </button>
                            </span>
                        ))}
                    </div>
                ) : (
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>Try example:</span>
                        <button
                            type="button"
                            onClick={() => {
                                setMedicines(["Warfarin", "Ibuprofen"]);
                                setResult(null);
                                setError("");
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium"
                        >
                            Warfarin + Ibuprofen
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                setMedicines(["Paracetamol", "Metformin"]);
                                setResult(null);
                                setError("");
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium"
                        >
                            Paracetamol + Metformin
                        </button>
                    </div>
                )}

                {error && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                        {error}
                    </div>
                )}

                <div className="flex justify-end">
                    <button
                        type="button"
                        onClick={handleCheck}
                        disabled={loading || medicines.length < 2}
                        className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm disabled:opacity-50 transition"
                    >
                        {loading ? t("interactions.checking") : t("interactions.checkBtn")}
                    </button>
                </div>
            </div>

            {/* Results Section */}
            {result && (
                <div className="space-y-4">
                    {result.interactions?.length === 0 ? (
                        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 flex items-center gap-4">
                            <div className="w-10 h-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-lg">
                                ✓
                            </div>
                            <div>
                                <h2 className="text-lg font-bold text-emerald-900">
                                    {t("interactions.noInteractions")}
                                </h2>
                                <p className="text-sm text-emerald-800 mt-0.5">
                                    Checked {result.drugs?.join(", ")} against OpenFDA interaction labels — all clear.
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-3">
                            <h2 className="text-lg font-bold text-slate-900">
                                Interactions Found ({result.interactions_found})
                            </h2>

                            {result.interactions.map((item, idx) => {
                                const sev = (item.severity || "moderate").toLowerCase();
                                const badgeStyle = SEVERITY_BADGE[sev] || SEVERITY_BADGE.moderate;
                                const pairLabel = Array.isArray(item.pair)
                                    ? item.pair.join(" + ")
                                    : "Drug Pair";
                                return (
                                    <div
                                        key={`${pairLabel}-${idx}`}
                                        className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm space-y-2.5"
                                    >
                                        <div className="flex flex-wrap items-center justify-between gap-2">
                                            <h3 className="font-bold text-base text-slate-900">
                                                {pairLabel}
                                            </h3>
                                            <span
                                                className={`px-3 py-1 rounded-full text-xs font-bold uppercase border ${badgeStyle}`}
                                            >
                                                {sev}
                                            </span>
                                        </div>

                                        <p className="text-sm text-slate-700 leading-relaxed">
                                            {item.description}
                                        </p>

                                        {item.disclaimer && (
                                            <p className="text-xs text-slate-400 pt-1">
                                                {item.disclaimer}
                                            </p>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

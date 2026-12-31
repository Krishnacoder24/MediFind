import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { searchMedicines } from "../services/medicineService";

export default function MedicineSearch() {
    const { t } = useTranslation();
    const [searchParams, setSearchParams] = useSearchParams();
    const query = searchParams.get("q") || "";

    const [input, setInput] = useState(query);
    const [localResults, setLocalResults] = useState([]);
    const [openFdaResults, setOpenFdaResults] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const navigate = useNavigate();

    useEffect(() => {
        setInput(query);

        if (!query.trim()) {
            setLocalResults([]);
            setOpenFdaResults([]);
            return;
        }

        let cancelled = false;
        const fetchResults = async () => {
            setLoading(true);
            setError("");
            try {
                const data = await searchMedicines(query);
                if (!cancelled) {
                    setLocalResults(data.local_results?.data || []);
                    setOpenFdaResults(data.openFDA_results?.data || []);
                }
            } catch (err) {
                if (!cancelled) {
                    setError(err.response?.data?.message || "Failed to fetch medicines. Is the backend running?");
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        fetchResults();
        return () => {
            cancelled = true;
        };
    }, [query]);

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!input.trim()) return;
        setSearchParams({ q: input.trim() });
    };

    return (
        <div className="max-w-6xl mx-auto px-6 py-10">
            {/* Pill Search Bar */}
            <form
                onSubmit={handleSubmit}
                className="w-full flex items-center bg-white rounded-full p-1.5 pl-4 sm:pl-5 shadow-[0_10px_25px_rgba(0,0,0,0.06)] border border-slate-200 mb-8 overflow-hidden"
            >
                <svg className="w-4 h-4 sm:w-5 sm:h-5 text-slate-400 mr-2 sm:mr-3 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z" />
                </svg>
                <input
                    type="text"
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={t("search.placeholder")}
                    className="flex-1 min-w-0 pr-2.5 py-2 text-sm text-slate-800 focus:outline-none bg-transparent truncate"
                />
                <button
                    type="submit"
                    className="px-4 sm:px-6 py-2.5 rounded-full bg-[#65d01e] hover:bg-[#57ba16] text-[#0f172a] text-xs font-bold uppercase tracking-wider transition shrink-0"
                >
                    {t("search.searchBtn")}
                </button>
            </form>

            {query && (
                <h1 className="text-xl font-bold text-slate-800 mb-6">
                    {t("search.resultsFor")} <span className="text-emerald-600">"{query}"</span>
                </h1>
            )}

            {error && (
                <div className="mb-6 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                    {error}
                </div>
            )}

            {/* Loading Skeleton */}
            {loading && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {Array.from({ length: 6 }).map((_, idx) => (
                        <div key={idx} className="bg-white border border-slate-200 rounded-2xl p-5 animate-pulse">
                            <div className="h-5 bg-slate-200 rounded w-2/3 mb-3" />
                            <div className="h-4 bg-slate-200 rounded w-1/2 mb-5" />
                            <div className="flex gap-2">
                                <div className="h-6 bg-slate-200 rounded-full w-20" />
                                <div className="h-6 bg-slate-200 rounded-full w-24" />
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Empty State */}
            {!loading && !error && query && localResults.length === 0 && (
                <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
                    <h2 className="text-lg font-bold text-slate-800">{t("search.noResultsTitle")}</h2>
                    <p className="mt-2 text-sm text-slate-600">
                        {t("search.noResultsDesc")}
                    </p>
                    <Link
                        to="/identify"
                        className="inline-block mt-4 px-5 py-2.5 rounded-xl bg-emerald-600 text-white text-sm font-semibold hover:bg-emerald-700"
                    >
                        {t("search.scanPhotoBtn")}
                    </Link>
                </div>
            )}

            {/* Medicine Cards Grid */}
            {!loading && localResults.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {localResults.map((med) => (
                        <div
                            key={med._id}
                            onClick={() => navigate(`/medicines/${med._id}`)}
                            className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm hover:shadow-md hover:border-emerald-400 transition cursor-pointer flex flex-col justify-between"
                        >
                            <div>
                                <div className="flex items-start justify-between gap-2">
                                    <h2 className="text-lg font-bold text-slate-900">{med.name}</h2>
                                    {med.strength && (
                                        <span className="text-xs font-semibold px-2 py-0.5 rounded bg-slate-100 text-slate-700">
                                            {med.strength}
                                        </span>
                                    )}
                                </div>
                                <p className="mt-1 text-sm text-slate-500">
                                    {med.generic_name || "Generic name unavailable"}
                                    {med.brand_name ? ` · ${med.brand_name}` : ""}
                                </p>
                            </div>

                            <div className="mt-4 flex flex-wrap gap-2">
                                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700">
                                    {med.category || "Other"}
                                </span>
                                <span
                                    className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
                                        med.prescription_required
                                            ? "bg-amber-50 text-amber-700"
                                            : "bg-sky-50 text-sky-700"
                                    }`}
                                >
                                    {med.prescription_required ? "Prescription Required" : "OTC"}
                                </span>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Additional Drug Reference Matches (if any) */}
            {!loading && openFdaResults.length > 0 && (
                <div className="mt-10">
                    <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-500 mb-3">
                        Additional Drug Reference Matches ({openFdaResults.length})
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {openFdaResults.map((fda, idx) => (
                            <div key={idx} className="bg-white border border-slate-200 rounded-xl p-4 text-sm">
                                <div className="font-bold text-slate-800">
                                    {fda.brand_name || fda.generic_name || "Drug Reference Entry"}
                                </div>
                                <div className="text-xs text-slate-500 mt-0.5">
                                    {fda.generic_name} · {fda.manufacturer || "Unknown manufacturer"}
                                </div>
                                {fda.usage_instructions && (
                                    <p className="mt-2 text-xs text-slate-600 line-clamp-3">
                                        {fda.usage_instructions}
                                    </p>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
}
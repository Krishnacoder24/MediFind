import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
    Bar,
    BarChart,
    CartesianGrid,
    Legend,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from "recharts";
import { getPharmacyAnalytics } from "../services/pharmacyService";

export default function PharmacyAnalytics() {
    const { t } = useTranslation();
    const [analytics, setAnalytics] = useState(null);
    const [expiryWindow, setExpiryWindow] = useState(30);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const load = async () => {
            setLoading(true);
            setError("");
            try {
                const data = await getPharmacyAnalytics();
                setAnalytics(data);
            } catch (err) {
                setError(err.response?.data?.message || "Failed to load pharmacy analytics.");
            } finally {
                setLoading(false);
            }
        };
        load();
    }, []);

    if (loading) {
        return (
            <div className="max-w-6xl mx-auto px-6 py-10 space-y-6">
                <div className="h-8 w-64 bg-slate-200 rounded animate-pulse" />
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    {[1, 2, 3].map((n) => (
                        <div key={n} className="h-28 bg-white border border-slate-200 rounded-2xl animate-pulse" />
                    ))}
                </div>
            </div>
        );
    }

    const expiryBuckets = analytics?.expiry_alerts || {};
    const expiryList =
        expiryWindow === 30
            ? expiryBuckets.within_30_days || []
            : expiryWindow === 60
            ? expiryBuckets.within_60_days || []
            : expiryBuckets.within_90_days || [];

    const topWeek = analytics?.top_searched_week || [];
    const stockHistory = analytics?.stock_history || [];
    const statusCounts = analytics?.stock_status_counts || {};

    return (
        <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900">{t("pharmacy.analyticsTitle")}</h1>
                    <p className="text-sm text-slate-500 mt-1">
                        {analytics?.pharmacy?.name || "Your Pharmacy"} ·{" "}
                        {analytics?.pharmacy?.city || "Local"} insights from MediFind SearchLog &amp; Inventory.
                    </p>
                </div>

                <Link
                    to="/pharmacy/dashboard"
                    className="px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition"
                >
                    ← Back to Dashboard
                </Link>
            </div>

            {error && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                    {error}
                </div>
            )}

            {/* KPI Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="bg-white border border-emerald-100 rounded-2xl p-5 shadow-[0_10px_28px_rgba(19,162,183,0.08)] hover:shadow-[0_14px_34px_rgba(19,162,183,0.14)] transition">
                    <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                            {t("pharmacy.patientsFound")}
                        </p>
                        <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z" />
                            </svg>
                        </span>
                    </div>
                    <p className="mt-2 text-3xl font-extrabold text-emerald-600">
                        {analytics?.patients_found_count ?? 0}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                        Searches with stock found nearby (of {analytics?.total_area_searches ?? 0} total)
                    </p>
                </div>

                <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-[0_10px_28px_rgba(15,23,42,0.06)] hover:shadow-[0_14px_34px_rgba(15,23,42,0.09)] transition">
                    <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                            {t("pharmacy.stockHealth")}
                        </p>
                        <span className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                            </svg>
                        </span>
                    </div>
                    <p className="mt-2 text-3xl font-extrabold text-slate-900">
                        {statusCounts.in_stock ?? 0}{" "}
                        <span className="text-sm font-semibold text-slate-400">in stock</span>
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                        {statusCounts.low_stock ?? 0} low · {statusCounts.out_of_stock ?? 0} out of stock
                    </p>
                </div>

                <div className="bg-white border border-amber-100 rounded-2xl p-5 shadow-[0_10px_28px_rgba(245,158,11,0.08)] hover:shadow-[0_14px_34px_rgba(245,158,11,0.14)] transition">
                    <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                            {t("pharmacy.expiring30")}
                        </p>
                        <span className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </span>
                    </div>
                    <p className="mt-2 text-3xl font-extrabold text-amber-600">
                        {(expiryBuckets.within_30_days || []).length}
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                        {(expiryBuckets.within_90_days || []).length} expiring within 90 days
                    </p>
                </div>
            </div>

            {/* Charts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Stock Status History Chart */}
                <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                    <div>
                        <h2 className="text-lg font-bold text-slate-900">{t("pharmacy.stockHistory")}</h2>
                        <p className="text-xs text-slate-500">
                            Frequency of low-stock and out-of-stock alerts over the past two weeks.
                        </p>
                    </div>

                    <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={stockHistory}>
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "#475569" }} />
                                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#475569" }} />
                                <Tooltip />
                                <Legend wrapperStyle={{ fontSize: "12px" }} />
                                <Bar
                                    dataKey="low_stock_events"
                                    name="Low Stock Alerts"
                                    fill="#f59e0b"
                                    radius={[4, 4, 0, 0]}
                                />
                                <Bar
                                    dataKey="out_of_stock_events"
                                    name="Out of Stock"
                                    fill="#ef4444"
                                    radius={[4, 4, 0, 0]}
                                />
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                </section>

                {/* Top Searched Medicines This Week */}
                <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                    <div className="flex items-center justify-between">
                        <div>
                            <h2 className="text-lg font-bold text-slate-900">
                                {t("pharmacy.topWeek")}
                            </h2>
                            <p className="text-xs text-slate-500">
                                Most requested medicines in {analytics?.pharmacy?.city || "your area"} (last 7 days).
                            </p>
                        </div>
                        <Link to="/pharmacy/heatmap" className="text-xs font-semibold text-emerald-600 hover:underline">
                            Heatmap →
                        </Link>
                    </div>

                    {topWeek.length === 0 ? (
                        <p className="text-sm text-slate-500 py-8 text-center">
                            No searches logged in your area during the last 7 days.
                        </p>
                    ) : (
                        <div className="space-y-2.5">
                            {topWeek.map((item, idx) => (
                                <div
                                    key={item.medicine_id}
                                    className="flex items-center justify-between p-3 rounded-xl border border-slate-100 bg-slate-50/70"
                                >
                                    <div className="flex items-center gap-3">
                                        <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center justify-center">
                                            {idx + 1}
                                        </span>
                                        <div>
                                            <p className="font-semibold text-sm text-slate-900">
                                                {item.name} {item.strength || ""}
                                            </p>
                                        </div>
                                    </div>
                                    <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-700">
                                        {item.search_count} searches
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>

            {/* Expiry Alerts: 30 / 60 / 90 Days */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-lg font-bold text-slate-900">{t("pharmacy.expiryAlerts")}</h2>
                        <p className="text-xs text-slate-500">
                            Review inventory batches expiring soon to minimize waste.
                        </p>
                    </div>

                    <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                        {[30, 60, 90].map((days) => (
                            <button
                                key={days}
                                type="button"
                                onClick={() => setExpiryWindow(days)}
                                className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                                    expiryWindow === days
                                        ? "bg-white text-emerald-700 shadow-sm"
                                        : "text-slate-600 hover:text-slate-900"
                                }`}
                            >
                                Next {days} Days
                            </button>
                        ))}
                    </div>
                </div>

                {expiryList.length === 0 ? (
                    <p className="text-sm text-emerald-700 font-medium">
                        No medicines expiring within the next {expiryWindow} days.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                                    <th className="py-2.5 pr-4">Medicine</th>
                                    <th className="py-2.5 px-4">Qty Left</th>
                                    <th className="py-2.5 px-4">Expiry Date</th>
                                    <th className="py-2.5 pl-4 text-right">Days Remaining</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {expiryList.map((item) => (
                                    <tr key={item._id}>
                                        <td className="py-3 pr-4 font-semibold text-slate-900">
                                            {item.name} {item.strength || ""}
                                        </td>
                                        <td className="py-3 px-4 text-slate-700">
                                            {item.quantity_in_stock}
                                        </td>
                                        <td className="py-3 px-4 text-slate-600">
                                            {new Date(item.expiry_date).toLocaleDateString()}
                                        </td>
                                        <td className="py-3 pl-4 text-right">
                                            <span
                                                className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                                    item.days_left <= 30
                                                        ? "bg-red-100 text-red-700"
                                                        : item.days_left <= 60
                                                        ? "bg-amber-100 text-amber-800"
                                                        : "bg-slate-100 text-slate-700"
                                                }`}
                                            >
                                                {item.days_left} days
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>
        </div>
    );
}

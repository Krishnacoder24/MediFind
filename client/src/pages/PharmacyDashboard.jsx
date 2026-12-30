import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../contexts/AuthContext";
import {
    getInventory,
    getShortageHeatmap,
    updateInventoryItem
} from "../services/pharmacyService";

export default function PharmacyDashboard() {
    const { t } = useTranslation();
    const { user } = useAuth();

    const [inventory, setInventory] = useState([]);
    const [heatmap, setHeatmap] = useState([]);
    const [pharmacyInfo, setPharmacyInfo] = useState(null);
    const [searchFilter, setSearchFilter] = useState("");
    const [updatingId, setUpdatingId] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const loadDashboard = async () => {
            setLoading(true);
            setError("");
            try {
                const [invData, heatData] = await Promise.all([
                    getInventory(),
                    getShortageHeatmap(user?.pharmacy_id).catch(() => ({ heatmap: [] }))
                ]);
                setInventory(invData.inventory || []);
                setHeatmap(heatData.heatmap || []);
                setPharmacyInfo(heatData.pharmacy || null);
            } catch (err) {
                setError(err.response?.data?.message || "Failed to load pharmacy dashboard.");
            } finally {
                setLoading(false);
            }
        };
        loadDashboard();
    }, [user?.pharmacy_id]);

    const handleOneClickStatus = async (item, nextStatus) => {
        const medId = item.medicine_id?._id;
        if (!medId || item.stock_status === nextStatus) return;

        const threshold = item.low_stock_threshold ?? 30;
        let payload;
        if (nextStatus === "in_stock") {
            payload = {
                stock_status: "in_stock",
                is_available: true,
                quantity_in_stock: Math.max(item.quantity_in_stock || 0, threshold + 20)
            };
        } else if (nextStatus === "low_stock") {
            payload = {
                stock_status: "low_stock",
                is_available: true,
                quantity_in_stock: Math.min(Math.max(1, item.quantity_in_stock || 10), threshold)
            };
        } else {
            payload = {
                stock_status: "out_of_stock",
                is_available: false,
                quantity_in_stock: 0
            };
        }

        // Optimistic update
        const previous = inventory;
        setUpdatingId(medId);
        setInventory((prev) =>
            prev.map((row) =>
                row.medicine_id?._id === medId
                    ? {
                          ...row,
                          stock_status: nextStatus,
                          is_available: payload.is_available,
                          quantity_in_stock: payload.quantity_in_stock
                      }
                    : row
            )
        );

        try {
            const res = await updateInventoryItem(medId, payload);
            if (res?.item) {
                setInventory((prev) =>
                    prev.map((row) =>
                        row.medicine_id?._id === medId
                            ? {
                                  ...row,
                                  ...res.item,
                                  medicine_id: row.medicine_id
                              }
                            : row
                    )
                );
            }
        } catch (err) {
            setInventory(previous);
            setError(err.response?.data?.message || "Failed to update stock status.");
        } finally {
            setUpdatingId(null);
        }
    };

    const totalCount = inventory.length;
    const availableCount = inventory.filter((i) => i.stock_status === "in_stock").length;
    const lowStockCount = inventory.filter((i) => i.stock_status === "low_stock").length;
    const outOfStockCount = inventory.filter((i) => i.stock_status === "out_of_stock").length;

    const warningItems = inventory.filter(
        (i) => i.stock_status === "low_stock" || i.stock_status === "out_of_stock"
    );

    const totalAreaSearches = heatmap.reduce((sum, h) => sum + (h.search_count || 0), 0);
    const totalUnmetSearches = heatmap.reduce((sum, h) => sum + (h.unmet_demand_count || 0), 0);

    const filteredInventory = inventory.filter((item) => {
        if (!searchFilter.trim()) return true;
        const q = searchFilter.toLowerCase();
        const name = item.medicine_id?.name?.toLowerCase() || "";
        const generic = item.medicine_id?.generic_name?.toLowerCase() || "";
        return name.includes(q) || generic.includes(q);
    });

    if (loading) {
        return (
            <div className="max-w-6xl mx-auto px-6 py-10 space-y-6">
                <div className="h-8 w-64 bg-slate-200 rounded animate-pulse" />
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[1, 2, 3, 4].map((n) => (
                        <div key={n} className="h-28 bg-white border border-slate-200 rounded-2xl animate-pulse" />
                    ))}
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900">
                        {pharmacyInfo?.name || t("pharmacy.dashboardTitle")}
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        {pharmacyInfo?.city ? `${pharmacyInfo.city} · ` : ""}
                        One-click stock updates and real-time area demand.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                    <Link
                        to="/pharmacy/inventory"
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition"
                    >
                        {t("pharmacy.manageInventory")}
                    </Link>
                    <Link
                        to="/pharmacy/heatmap"
                        className="px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition"
                    >
                        {t("pharmacy.demandHeatmap")}
                    </Link>
                </div>
            </div>

            {error && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                    {error}
                </div>
            )}

            {/* 4 Stat Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-[0_10px_28px_rgba(15,23,42,0.06)] hover:shadow-[0_14px_34px_rgba(15,23,42,0.09)] transition">
                    <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                            {t("pharmacy.totalMedicines")}
                        </p>
                        <span className="w-8 h-8 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                            </svg>
                        </span>
                    </div>
                    <p className="mt-2 text-3xl font-extrabold text-slate-900">{totalCount}</p>
                    <p className="mt-1 text-xs text-slate-400">In your inventory</p>
                </div>

                <div className="bg-white border border-emerald-100 rounded-2xl p-5 shadow-[0_10px_28px_rgba(19,162,183,0.08)] hover:shadow-[0_14px_34px_rgba(19,162,183,0.14)] transition">
                    <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                            {t("pharmacy.available")}
                        </p>
                        <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                            </svg>
                        </span>
                    </div>
                    <p className="mt-2 text-3xl font-extrabold text-emerald-600">{availableCount}</p>
                    <p className="mt-1 text-xs text-slate-400">Ready for pickup</p>
                </div>

                <div className="bg-white border border-amber-100 rounded-2xl p-5 shadow-[0_10px_28px_rgba(245,158,11,0.08)] hover:shadow-[0_14px_34px_rgba(245,158,11,0.14)] transition">
                    <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">
                            {t("pharmacy.lowStock")}
                        </p>
                        <span className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v2m0 4h.01M10.29 3.86l-7.4 12.82A1 1 0 003.75 18h16.5a1 1 0 00.86-1.32l-7.4-12.82a1 1 0 00-1.72 0z" />
                            </svg>
                        </span>
                    </div>
                    <p className="mt-2 text-3xl font-extrabold text-amber-600">{lowStockCount}</p>
                    <p className="mt-1 text-xs text-slate-400">Below reorder threshold</p>
                </div>

                <div className="bg-white border border-red-100 rounded-2xl p-5 shadow-[0_10px_28px_rgba(239,68,68,0.08)] hover:shadow-[0_14px_34px_rgba(239,68,68,0.14)] transition">
                    <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wide text-red-700">
                            {t("pharmacy.outOfStock")}
                        </p>
                        <span className="w-8 h-8 rounded-xl bg-red-50 text-red-600 flex items-center justify-center">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                            </svg>
                        </span>
                    </div>
                    <p className="mt-2 text-3xl font-extrabold text-red-600">{outOfStockCount}</p>
                    <p className="mt-1 text-xs text-slate-400">Needs restocking</p>
                </div>
            </div>

            {/* Quick Inventory Table with One-Click Toggle */}
            <section className="bg-white border border-slate-100 rounded-2xl p-6 shadow-[0_10px_28px_rgba(15,23,42,0.06)] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-lg font-bold text-slate-900">{t("pharmacy.quickInventory")}</h2>
                        <p className="text-xs text-slate-500">
                            Click any status pill to update stock availability in one click.
                        </p>
                    </div>
                    <input
                        type="text"
                        value={searchFilter}
                        onChange={(e) => setSearchFilter(e.target.value)}
                        placeholder="Filter medicines..."
                        className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />
                </div>

                {filteredInventory.length === 0 ? (
                    <p className="text-sm text-slate-500 py-4">
                        No inventory items found.{" "}
                        <Link to="/pharmacy/inventory" className="text-emerald-600 font-semibold underline">
                            Add medicines to your inventory
                        </Link>
                        .
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead>
                                <tr className="border-b border-slate-200 text-xs uppercase text-slate-500">
                                    <th className="py-3 pr-4">Medicine</th>
                                    <th className="py-3 px-4">One-Click Status</th>
                                    <th className="py-3 px-4">Quantity</th>
                                    <th className="py-3 pl-4">Expiry Date</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredInventory.map((item) => {
                                    const med = item.medicine_id || {};
                                    const isUpdating = updatingId === med._id;
                                    return (
                                        <tr key={item._id} className="hover:bg-slate-50/70">
                                            <td className="py-3.5 pr-4">
                                                <div className="font-bold text-slate-900">
                                                    {med.name || "Unknown"}
                                                </div>
                                                <div className="text-xs text-slate-500">
                                                    {med.generic_name || ""} {med.strength ? `· ${med.strength}` : ""}
                                                </div>
                                            </td>

                                            <td className="py-3.5 px-4">
                                                <div className="inline-flex rounded-xl bg-slate-100 p-1 gap-1">
                                                    <button
                                                        type="button"
                                                        disabled={isUpdating}
                                                        onClick={() => handleOneClickStatus(item, "in_stock")}
                                                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                                                            item.stock_status === "in_stock"
                                                                ? "bg-emerald-600 text-white shadow-sm"
                                                                : "text-slate-600 hover:text-slate-900"
                                                        }`}
                                                    >
                                                        Available
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={isUpdating}
                                                        onClick={() => handleOneClickStatus(item, "low_stock")}
                                                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                                                            item.stock_status === "low_stock"
                                                                ? "bg-amber-500 text-white shadow-sm"
                                                                : "text-slate-600 hover:text-slate-900"
                                                        }`}
                                                    >
                                                        Low
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={isUpdating}
                                                        onClick={() => handleOneClickStatus(item, "out_of_stock")}
                                                        className={`px-2.5 py-1 rounded-lg text-xs font-semibold transition ${
                                                            item.stock_status === "out_of_stock"
                                                                ? "bg-red-600 text-white shadow-sm"
                                                                : "text-slate-600 hover:text-slate-900"
                                                        }`}
                                                    >
                                                        Out
                                                    </button>
                                                </div>
                                            </td>

                                            <td className="py-3.5 px-4 font-semibold text-slate-800">
                                                {item.quantity_in_stock}
                                            </td>

                                            <td className="py-3.5 pl-4 text-xs text-slate-500">
                                                {item.expiry_date
                                                    ? new Date(item.expiry_date).toLocaleDateString()
                                                    : "N/A"}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </section>

            {/* Bottom Grid: Low Stock Warnings + Today's Activity */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Low Stock Warnings Panel */}
                <section className="bg-white border border-slate-100 rounded-2xl p-6 shadow-[0_10px_28px_rgba(15,23,42,0.06)] space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-bold text-slate-900">
                            {t("pharmacy.lowStockWarnings")} ({warningItems.length})
                        </h2>
                        <Link to="/pharmacy/inventory" className="text-xs font-semibold text-emerald-600 hover:underline">
                            Restock →
                        </Link>
                    </div>

                    {warningItems.length === 0 ? (
                        <p className="text-sm text-emerald-700 font-medium">
                            All stocked medicines are above their threshold.
                        </p>
                    ) : (
                        <div className="space-y-2.5">
                            {warningItems.slice(0, 6).map((item) => {
                                const isOut = item.stock_status === "out_of_stock";
                                return (
                                    <div
                                        key={`warn-${item._id}`}
                                        className={`rounded-xl p-3.5 border flex items-center justify-between gap-3 ${
                                            isOut
                                                ? "bg-red-50/70 border-red-200"
                                                : "bg-amber-50/70 border-amber-200"
                                        }`}
                                    >
                                        <div>
                                            <p className="font-bold text-sm text-slate-900">
                                                {item.medicine_id?.name || "Medicine"}
                                            </p>
                                            <p className="text-xs text-slate-600">
                                                {item.quantity_in_stock} left (threshold: {item.low_stock_threshold ?? 30})
                                            </p>
                                        </div>
                                        <span
                                            className={`px-2.5 py-0.5 rounded-full text-xs font-bold uppercase ${
                                                isOut
                                                    ? "bg-red-100 text-red-700"
                                                    : "bg-amber-100 text-amber-800"
                                            }`}
                                        >
                                            {isOut ? "Out of Stock" : "Low Stock"}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>

                {/* Today's Area Activity */}
                <section className="bg-white border border-slate-100 rounded-2xl p-6 shadow-[0_10px_28px_rgba(15,23,42,0.06)] space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-bold text-slate-900">{t("pharmacy.todaysActivity")}</h2>
                        <Link to="/pharmacy/heatmap" className="text-xs font-semibold text-emerald-600 hover:underline">
                            Full Heatmap →
                        </Link>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4">
                            <p className="text-xs font-semibold text-emerald-800 uppercase">
                                Local Searches
                            </p>
                            <p className="mt-1 text-2xl font-extrabold text-emerald-700">
                                {totalAreaSearches}
                            </p>
                            <p className="text-xs text-emerald-700/80 mt-0.5">
                                Patients searching in {pharmacyInfo?.city || "your area"}
                            </p>
                        </div>

                        <div className="rounded-xl bg-amber-50 border border-amber-200 p-4">
                            <p className="text-xs font-semibold text-amber-800 uppercase">
                                Unmet Demand
                            </p>
                            <p className="mt-1 text-2xl font-extrabold text-amber-700">
                                {totalUnmetSearches}
                            </p>
                            <p className="text-xs text-amber-700/80 mt-0.5">
                                Searches with no nearby stock
                            </p>
                        </div>
                    </div>

                    {heatmap.length > 0 && (
                        <div className="space-y-2">
                            <p className="text-xs font-semibold uppercase text-slate-500">
                                Top Searched Nearby
                            </p>
                            {heatmap.slice(0, 3).map((item) => (
                                <div
                                    key={item.medicine_id}
                                    className="flex items-center justify-between text-sm py-1.5 border-b border-slate-100 last:border-0"
                                >
                                    <span className="font-medium text-slate-800">{item.name}</span>
                                    <span className="text-xs font-semibold text-slate-600">
                                        {item.search_count} searches
                                    </span>
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}

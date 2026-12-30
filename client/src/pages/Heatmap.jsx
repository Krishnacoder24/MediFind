import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
    Bar,
    BarChart,
    CartesianGrid,
    Cell,
    ResponsiveContainer,
    Tooltip,
    XAxis,
    YAxis
} from "recharts";
import { useAuth } from "../contexts/AuthContext";
import { addInventoryItem, getShortageHeatmap } from "../services/pharmacyService";

const DATE_FILTERS = [
    { key: "today", label: "Today" },
    { key: "week", label: "This Week" },
    { key: "month", label: "This Month" }
];

const getDefaultExpiry = () => {
    const d = new Date();
    d.setFullYear(d.getFullYear() + 1);
    return d.toISOString().slice(0, 10);
};

function HeatmapTooltip({ active, payload }) {
    if (!active || !payload || !payload.length) return null;
    const item = payload[0].payload;
    return (
        <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-lg text-xs space-y-1">
            <p className="font-bold text-slate-900">{item.name}</p>
            <p className="text-slate-600">
                Total Searches: <strong>{item.search_count}</strong>
            </p>
            <p className="text-slate-600">
                Unmet Demand: <strong>{item.unmet_demand_count}</strong>
            </p>
            <p className={item.stocked_by_pharmacy ? "text-emerald-700 font-semibold" : "text-red-600 font-semibold"}>
                {item.stocked_by_pharmacy
                    ? `In Stock (${item.quantity_in_stock} units)`
                    : "Not Stocked in Your Store"}
            </p>
        </div>
    );
}

export default function Heatmap() {
    const { t } = useTranslation();
    const { user } = useAuth();

    const [range, setRange] = useState("month");
    const [pharmacy, setPharmacy] = useState(null);
    const [heatmap, setHeatmap] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // Quick Add to Inventory modal for red bars
    const [quickAddMed, setQuickAddMed] = useState(null);
    const [quickForm, setQuickForm] = useState({
        quantity_in_stock: 50,
        price: 25,
        expiry_date: getDefaultExpiry(),
        low_stock_threshold: 30
    });
    const [saving, setSaving] = useState(false);

    const loadHeatmap = async (selectedRange) => {
        setLoading(true);
        setError("");
        try {
            const data = await getShortageHeatmap(user?.pharmacy_id, selectedRange);
            setPharmacy(data.pharmacy || null);
            setHeatmap(data.heatmap || []);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load shortage heatmap.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadHeatmap(range);
    }, [range, user?.pharmacy_id]);

    const handleQuickAddSubmit = async (e) => {
        e.preventDefault();
        if (!quickAddMed?.medicine_id) return;
        setSaving(true);
        setError("");
        setMessage("");
        try {
            await addInventoryItem({
                medicine_id: quickAddMed.medicine_id,
                quantity_in_stock: Number(quickForm.quantity_in_stock),
                price: Number(quickForm.price),
                expiry_date: quickForm.expiry_date,
                low_stock_threshold: Number(quickForm.low_stock_threshold)
            });
            setMessage(`Added ${quickAddMed.name} to your inventory!`);
            setQuickAddMed(null);
            await loadHeatmap(range);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to add medicine to inventory.");
        } finally {
            setSaving(false);
        }
    };

    const missingItems = heatmap.filter((item) => !item.stocked_by_pharmacy);

    return (
        <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
            {/* Header & Date Filter */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900">{t("pharmacy.heatmapTitle")}</h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Top 20 most searched medicines in{" "}
                        <strong>{pharmacy?.city || "your area"}</strong>
                        {pharmacy?.pincode ? ` (${pharmacy.pincode})` : ""}.
                    </p>
                </div>

                <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                    {[
                        { key: "today", label: t("pharmacy.today") },
                        { key: "week", label: t("pharmacy.thisWeek") },
                        { key: "month", label: t("pharmacy.thisMonth") }
                    ].map((f) => (
                        <button
                            key={f.key}
                            type="button"
                            onClick={() => setRange(f.key)}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                                range === f.key
                                    ? "bg-white text-emerald-700 shadow-sm"
                                    : "text-slate-600 hover:text-slate-900"
                            }`}
                        >
                            {f.label}
                        </button>
                    ))}
                </div>
            </div>

            {error && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                    {error}
                </div>
            )}

            {message && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
                    {message}
                </div>
            )}

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-5 text-xs font-semibold text-slate-600">
                <span className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded bg-emerald-600 inline-block" /> Stocked by Your Pharmacy
                </span>
                <span className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded bg-red-600 inline-block" /> Not Stocked (Opportunity)
                </span>
            </div>

            {/* Recharts Bar Chart */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm">
                {loading ? (
                    <div className="h-80 bg-slate-100 rounded-xl animate-pulse" />
                ) : heatmap.length === 0 ? (
                    <div className="h-64 flex flex-col items-center justify-center text-center text-sm text-slate-500 space-y-2">
                        <p className="font-semibold text-slate-700">
                            No local searches recorded for this timeframe yet.
                        </p>
                        <p className="text-xs">
                            Try switching to &ldquo;This Month&rdquo; or run a medicine search in your city to populate demand data.
                        </p>
                    </div>
                ) : (
                    <div className="h-80 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                data={heatmap}
                                margin={{ top: 10, right: 20, left: 0, bottom: 50 }}
                            >
                                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                                <XAxis
                                    dataKey="name"
                                    angle={-25}
                                    textAnchor="end"
                                    interval={0}
                                    height={65}
                                    tick={{ fontSize: 11, fill: "#475569" }}
                                />
                                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#475569" }} />
                                <Tooltip content={<HeatmapTooltip />} />
                                <Bar dataKey="search_count" radius={[6, 6, 0, 0]}>
                                    {heatmap.map((entry) => (
                                        <Cell
                                            key={entry.medicine_id}
                                            fill={entry.stocked_by_pharmacy ? "#16a34a" : "#dc2626"}
                                        />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                )}
            </div>

            {/* Red Bars: Missing High-Demand Medicines */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                        <h2 className="text-lg font-bold text-slate-900">
                            {t("pharmacy.unstockedTitle")} ({missingItems.length})
                        </h2>
                        <p className="text-xs text-slate-500">
                            Patients nearby searched for these medicines, but your store does not stock them yet.
                        </p>
                    </div>
                    <Link
                        to="/pharmacy/inventory"
                        className="text-xs font-semibold text-emerald-600 hover:underline"
                    >
                        View Full Inventory →
                    </Link>
                </div>

                {missingItems.length === 0 ? (
                    <p className="text-sm text-emerald-700 font-medium">
                        Great news — you already stock all top-searched medicines in this timeframe!
                    </p>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {missingItems.map((item) => (
                            <div
                                key={item.medicine_id}
                                className="border border-red-200 bg-red-50/40 rounded-xl p-4 flex items-center justify-between gap-3"
                            >
                                <div>
                                    <p className="font-bold text-slate-900">
                                        {item.name} {item.strength || ""}
                                    </p>
                                    <p className="text-xs text-slate-600 mt-0.5">
                                        <strong>{item.search_count}</strong> searches ·{" "}
                                        <strong>{item.unmet_demand_count}</strong> unmet
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setQuickAddMed(item)}
                                    className="shrink-0 px-3.5 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-semibold transition"
                                >
                                    {t("pharmacy.addToInventory")}
                                </button>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* Quick Add Modal */}
            {quickAddMed && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-4 shadow-xl">
                        <h2 className="text-lg font-bold text-slate-900">
                            Add {quickAddMed.name} to Inventory
                        </h2>
                        <form onSubmit={handleQuickAddSubmit} className="space-y-3">
                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Quantity *
                                    </label>
                                    <input
                                        type="number"
                                        min={1}
                                        required
                                        value={quickForm.quantity_in_stock}
                                        onChange={(e) =>
                                            setQuickForm((p) => ({ ...p, quantity_in_stock: e.target.value }))
                                        }
                                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Price (₹) *
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        step="0.5"
                                        required
                                        value={quickForm.price}
                                        onChange={(e) =>
                                            setQuickForm((p) => ({ ...p, price: e.target.value }))
                                        }
                                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Expiry Date *
                                </label>
                                <input
                                    type="date"
                                    required
                                    value={quickForm.expiry_date}
                                    onChange={(e) =>
                                        setQuickForm((p) => ({ ...p, expiry_date: e.target.value }))
                                    }
                                    className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                                />
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setQuickAddMed(null)}
                                    className="px-4 py-2 rounded-xl border border-slate-300 text-sm text-slate-700"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={saving}
                                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-60"
                                >
                                    {saving ? "Saving..." : "Add to Inventory"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

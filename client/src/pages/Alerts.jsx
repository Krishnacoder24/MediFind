import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../contexts/AuthContext";
import { createRestockAlert, getAlerts, markAlertAsRead } from "../services/alertService";
import { getMedicineAvailability, searchMedicines } from "../services/medicineService";
import { getPharmacyAlertsSummary, updateInventoryItem } from "../services/pharmacyService";

const ALERT_TYPE_LABELS = {
    restock_available: { label: "Restock", style: "bg-emerald-100 text-emerald-800" },
    low_stock: { label: "Low Stock", style: "bg-amber-100 text-amber-800" },
    patient_low_stock: { label: "Refill Needed", style: "bg-red-100 text-red-700" },
    advance_intimation: { label: "Reservation", style: "bg-sky-100 text-sky-800" },
    expiry_warning: { label: "Expiring Soon", style: "bg-orange-100 text-orange-800" }
};

export default function Alerts() {
    const { t } = useTranslation();
    const { role } = useAuth();

    const [alerts, setAlerts] = useState([]);
    const [activeTab, setActiveTab] = useState("all");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    // Nearest availability map for restock_available alerts: { [medicineId]: pharmacy | null }
    const [nearestMap, setNearestMap] = useState({});

    // Quick Restock Alert creator (for patients)
    const [medQuery, setMedQuery] = useState("");
    const [medOptions, setMedOptions] = useState([]);
    const [restockMsg, setRestockMsg] = useState("");

    // Pharmacist alerts summary (low stock + patient restock requests)
    const [pharmacySummary, setPharmacySummary] = useState({
        low_stock_alerts: [],
        restock_requests: []
    });
    const [editingStockId, setEditingStockId] = useState(null);
    const [quickQty, setQuickQty] = useState(50);

    const loadAlertsAndRestocks = async () => {
        setLoading(true);
        setError("");
        try {
            const [data, summaryData] = await Promise.all([
                getAlerts(),
                role === "pharmacist"
                    ? getPharmacyAlertsSummary().catch(() => ({ low_stock_alerts: [], restock_requests: [] }))
                    : Promise.resolve(null)
            ]);
            if (summaryData) {
                setPharmacySummary(summaryData);
            }
            const list = (data.alerts || []).sort(
                (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
            );
            setAlerts(list);

            // Fetch nearest availability for medicines in restock_available alerts
            const restockMedIds = [
                ...new Set(
                    list
                        .filter((a) => a.alert_type === "restock_available" && a.medicine_id?._id)
                        .map((a) => a.medicine_id._id)
                )
            ];

            if (restockMedIds.length > 0) {
                const coords = await new Promise((resolve) => {
                    if (!navigator.geolocation) return resolve({ lat: 23.02, lng: 72.57 });
                    navigator.geolocation.getCurrentPosition(
                        (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
                        () => resolve({ lat: 23.02, lng: 72.57 }),
                        { timeout: 1500 }
                    );
                });

                const availEntries = await Promise.all(
                    restockMedIds.map(async (medId) => {
                        try {
                            const res = await getMedicineAvailability(medId, coords.lat, coords.lng, 10);
                            const available = (res.pharmacies || []).find(
                                (p) => p.stock_status !== "out_of_stock"
                            );
                            return [medId, available || null];
                        } catch {
                            return [medId, null];
                        }
                    })
                );
                setNearestMap(Object.fromEntries(availEntries));
            }
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load alerts.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAlertsAndRestocks();
    }, []);

    // Search medicines for setting a new restock alert
    useEffect(() => {
        if (role !== "patient" || !medQuery.trim()) {
            setMedOptions([]);
            return;
        }
        let active = true;
        const timer = setTimeout(async () => {
            try {
                const data = await searchMedicines(medQuery.trim());
                if (active) setMedOptions(data.medicines || []);
            } catch {
                if (active) setMedOptions([]);
            }
        }, 250);
        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [medQuery, role]);

    const handleMarkRead = async (alert) => {
        if (alert.is_read) return;
        try {
            await markAlertAsRead(alert._id);
            setAlerts((prev) =>
                prev.map((a) => (a._id === alert._id ? { ...a, is_read: true } : a))
            );
        } catch {
            // Keep UI stable on error
        }
    };

    const handleCreateRestock = async (med) => {
        setRestockMsg("");
        setError("");
        try {
            await createRestockAlert(med._id);
            setMedQuery("");
            setMedOptions([]);
            setRestockMsg(`Restock alert set for ${med.name}.`);
            await loadAlertsAndRestocks();
        } catch (err) {
            setError(err.response?.data?.message || "Could not create restock alert.");
        }
    };

    const handleQuickStockSave = async (medId, medName) => {
        setError("");
        setRestockMsg("");
        try {
            const qty = Math.max(0, Number(quickQty) || 0);
            await updateInventoryItem(medId, {
                quantity_in_stock: qty,
                is_available: qty > 0
            });
            setEditingStockId(null);
            setRestockMsg(`Updated stock for ${medName} to ${qty} units.`);
            await loadAlertsAndRestocks();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to update stock.");
        }
    };

    const filteredAlerts = alerts.filter((a) => {
        if (activeTab === "unread") return !a.is_read;
        if (activeTab === "read") return a.is_read;
        return true;
    });

    const unreadCount = alerts.filter((a) => !a.is_read).length;
    const readCount = alerts.filter((a) => a.is_read).length;
    const restockAlerts = alerts.filter((a) => a.alert_type === "restock_available");

    return (
        <div className="max-w-5xl mx-auto px-6 py-8 space-y-8">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900">{t("alerts.title")}</h1>
                    <p className="text-sm text-slate-500 mt-1">
                        {t("alerts.subtitle")}
                    </p>
                </div>

                {/* Filter Tabs */}
                <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                    {[
                        { key: "all", label: `${t("alerts.all")} (${alerts.length})` },
                        { key: "unread", label: `${t("alerts.unread")} (${unreadCount})` },
                        { key: "read", label: `${t("alerts.read")} (${readCount})` }
                    ].map((tab) => (
                        <button
                            key={tab.key}
                            type="button"
                            onClick={() => setActiveTab(tab.key)}
                            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold transition ${
                                activeTab === tab.key
                                    ? "bg-white text-emerald-700 shadow-sm"
                                    : "text-slate-600 hover:text-slate-900"
                            }`}
                        >
                            {tab.label}
                        </button>
                    ))}
                </div>
            </div>

            {error && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                    {error}
                </div>
            )}

            {restockMsg && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm">
                    {restockMsg}
                </div>
            )}

            {/* Pharmacist-Specific Alerts: Low Stock + Patient Restock Requests */}
            {role === "pharmacist" && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    {/* Low-Stock Alerts */}
                    <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                        <div className="flex items-center justify-between">
                            <div>
                                <h2 className="text-lg font-bold text-slate-900">
                                    Low-Stock Alerts ({pharmacySummary.low_stock_alerts?.length || 0})
                                </h2>
                                <p className="text-xs text-slate-500">
                                    Medicines at or below their reorder threshold.
                                </p>
                            </div>
                            <Link to="/pharmacy/inventory" className="text-xs font-semibold text-emerald-600 hover:underline">
                                Full Inventory →
                            </Link>
                        </div>

                        {(pharmacySummary.low_stock_alerts || []).length === 0 ? (
                            <p className="text-sm text-emerald-700 font-medium">
                                All inventory items are above threshold!
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {pharmacySummary.low_stock_alerts.map((item) => {
                                    const isEditing = editingStockId === item.medicine_id;
                                    const isOut = item.quantity_in_stock <= 0;
                                    return (
                                        <div
                                            key={item._id}
                                            className={`rounded-xl p-4 border space-y-2.5 ${
                                                isOut
                                                    ? "bg-red-50/70 border-red-200"
                                                    : "bg-amber-50/70 border-amber-200"
                                            }`}
                                        >
                                            <div className="flex flex-wrap items-center justify-between gap-2">
                                                <div>
                                                    <p className="font-bold text-sm text-slate-900">
                                                        {item.name} {item.strength || ""}
                                                    </p>
                                                    <p className="text-xs text-slate-600">
                                                        Current Qty: <strong>{item.quantity_in_stock}</strong> · Threshold:{" "}
                                                        <strong>{item.low_stock_threshold}</strong>
                                                    </p>
                                                </div>

                                                {!isEditing && (
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            setEditingStockId(item.medicine_id);
                                                            setQuickQty(Math.max(50, item.low_stock_threshold + 20));
                                                        }}
                                                        className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                                                    >
                                                        Update stock
                                                    </button>
                                                )}
                                            </div>

                                            {isEditing && (
                                                <div className="flex items-center gap-2 pt-1">
                                                    <input
                                                        type="number"
                                                        min={0}
                                                        value={quickQty}
                                                        onChange={(e) => setQuickQty(e.target.value)}
                                                        className="w-24 px-2.5 py-1.5 rounded-lg border border-slate-300 text-xs bg-white"
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => handleQuickStockSave(item.medicine_id, item.name)}
                                                        className="px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                                                    >
                                                        Save
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setEditingStockId(null)}
                                                        className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-600 text-xs font-semibold"
                                                    >
                                                        Cancel
                                                    </button>
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}
                            </div>
                        )}
                    </section>

                    {/* Patient Restock Requests */}
                    <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                        <div>
                            <h2 className="text-lg font-bold text-slate-900">
                                Patient Restock Requests ({pharmacySummary.restock_requests?.length || 0})
                            </h2>
                            <p className="text-xs text-slate-500">
                                How many patients are waiting for each out-of-stock medicine.
                            </p>
                        </div>

                        {(pharmacySummary.restock_requests || []).length === 0 ? (
                            <p className="text-sm text-slate-500">
                                No active patient restock requests right now.
                            </p>
                        ) : (
                            <div className="space-y-3">
                                {pharmacySummary.restock_requests.map((reqItem) => (
                                    <div
                                        key={reqItem.medicine_id}
                                        className="border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3"
                                    >
                                        <div>
                                            <p className="font-bold text-sm text-slate-900">
                                                {reqItem.name} {reqItem.strength || ""}
                                            </p>
                                            <p className="text-xs text-slate-500">
                                                {reqItem.generic_name || "Medicine"}
                                            </p>
                                        </div>
                                        <span className="shrink-0 px-3 py-1 rounded-full bg-sky-100 text-sky-800 text-xs font-bold">
                                            {reqItem.waiting_patients_count} patient
                                            {reqItem.waiting_patients_count === 1 ? "" : "s"} waiting
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </section>
                </div>
            )}

            {/* Alerts List */}
            <section className="space-y-3">
                {loading ? (
                    <div className="space-y-3">
                        {[1, 2, 3].map((n) => (
                            <div key={n} className="h-20 bg-white border border-slate-200 rounded-2xl animate-pulse" />
                        ))}
                    </div>
                ) : filteredAlerts.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
                        {t("alerts.noAlerts")}
                    </div>
                ) : (
                    filteredAlerts.map((alert) => {
                        const typeInfo = ALERT_TYPE_LABELS[alert.alert_type] || {
                            label: alert.alert_type?.replace(/_/g, " ") || "Alert",
                            style: "bg-slate-100 text-slate-700"
                        };
                        return (
                            <div
                                key={alert._id}
                                onClick={() => handleMarkRead(alert)}
                                className={`rounded-2xl p-5 border transition flex flex-wrap items-start justify-between gap-4 ${
                                    alert.is_read
                                        ? "bg-white border-slate-200"
                                        : "bg-amber-50/60 border-amber-200 cursor-pointer hover:border-amber-300"
                                }`}
                            >
                                <div className="space-y-1.5">
                                    <div className="flex flex-wrap items-center gap-2">
                                        {!alert.is_read && (
                                            <span
                                                className="w-2.5 h-2.5 rounded-full bg-emerald-500 inline-block"
                                                title="Unread"
                                            />
                                        )}
                                        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${typeInfo.style}`}>
                                            {typeInfo.label}
                                        </span>
                                        {alert.medicine_id?.name && (
                                            <span className="font-bold text-slate-900 text-sm">
                                                {alert.medicine_id.name}
                                            </span>
                                        )}
                                        <span className="text-xs text-slate-400">
                                            · {new Date(alert.createdAt).toLocaleString()}
                                        </span>
                                    </div>

                                    <p className="text-sm text-slate-700">{alert.message}</p>
                                </div>

                                <span
                                    className={`shrink-0 px-2.5 py-1 rounded-lg text-xs font-semibold ${
                                        alert.is_read
                                            ? "bg-slate-100 text-slate-500"
                                            : "bg-white border border-amber-300 text-amber-800"
                                    }`}
                                >
                                    {alert.is_read ? t("alerts.readLabel") : t("alerts.unreadClick")}
                                </span>
                            </div>
                        );
                    })
                )}
            </section>

            {/* Restock Alerts Section (Patient) */}
            {role !== "pharmacist" && (
            <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-lg font-bold text-slate-900">{t("alerts.restockTitle")}</h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                            {t("alerts.restockSubtitle")}
                        </p>
                    </div>
                </div>

                {role === "patient" && (
                    <div className="relative">
                        <input
                            type="text"
                            value={medQuery}
                            onChange={(e) => setMedQuery(e.target.value)}
                            placeholder="Search a medicine to add a restock notification..."
                            className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                        />
                        {medOptions.length > 0 && (
                            <div className="mt-2 border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-44 overflow-y-auto">
                                {medOptions.slice(0, 6).map((m) => (
                                    <button
                                        key={m._id}
                                        type="button"
                                        onClick={() => handleCreateRestock(m)}
                                        className="w-full text-left px-4 py-2.5 text-sm hover:bg-emerald-50 flex items-center justify-between"
                                    >
                                        <span className="font-semibold text-slate-800">
                                            {m.name} {m.strength || ""}
                                        </span>
                                        <span className="text-xs font-semibold text-emerald-700">
                                            + Set Restock Alert
                                        </span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                )}

                {restockAlerts.length === 0 ? (
                    <p className="text-sm text-slate-500">
                        {t("alerts.noRestockAlerts")}
                    </p>
                ) : (
                    <div className="space-y-3">
                        {restockAlerts.map((item) => {
                            const med = item.medicine_id || {};
                            const nearest = med._id ? nearestMap[med._id] : null;
                            return (
                                <div
                                    key={`restock-${item._id}`}
                                    className="border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4"
                                >
                                    <div className="space-y-1">
                                        <div className="font-bold text-slate-900">
                                            {med.name || "Medicine"} {med.strength || ""}
                                        </div>
                                        {nearest ? (
                                            <p className="text-xs text-emerald-700 font-medium">
                                                Available nearby: <strong>{nearest.name}</strong> ({nearest.distance} km ·{" "}
                                                {nearest.quantity_in_stock} in stock
                                                {nearest.price != null ? ` · ₹${nearest.price}` : ""})
                                            </p>
                                        ) : (
                                            <p className="text-xs text-slate-500">
                                                Currently out of stock within 10 km — we&apos;ll notify you when restocked.
                                            </p>
                                        )}
                                    </div>

                                    {med._id && (
                                        <Link
                                            to={`/medicines/${med._id}/availability`}
                                            className="shrink-0 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                                        >
                                            {t("alerts.checkMap")}
                                        </Link>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
            )}
        </div>
    );
}

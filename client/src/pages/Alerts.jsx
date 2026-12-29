import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { createRestockAlert, getAlerts, markAlertAsRead } from "../services/alertService";
import { getMedicineAvailability, searchMedicines } from "../services/medicineService";

const ALERT_TYPE_LABELS = {
    restock_available: { label: "Restock", style: "bg-emerald-100 text-emerald-800" },
    low_stock: { label: "Low Stock", style: "bg-amber-100 text-amber-800" },
    patient_low_stock: { label: "Refill Needed", style: "bg-red-100 text-red-700" },
    advance_intimation: { label: "Reservation", style: "bg-sky-100 text-sky-800" },
    expiry_warning: { label: "Expiring Soon", style: "bg-orange-100 text-orange-800" }
};

export default function Alerts() {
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

    const loadAlertsAndRestocks = async () => {
        setLoading(true);
        setError("");
        try {
            const data = await getAlerts();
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
                    <h1 className="text-3xl font-extrabold text-slate-900">Alerts &amp; Notifications</h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Click any unread notification to mark it as read.
                    </p>
                </div>

                {/* Filter Tabs */}
                <div className="inline-flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                    {[
                        { key: "all", label: `All (${alerts.length})` },
                        { key: "unread", label: `Unread (${unreadCount})` },
                        { key: "read", label: `Read (${readCount})` }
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
                        No {activeTab === "all" ? "" : activeTab} alerts found.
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
                                    {alert.is_read ? "Read" : "Unread · Click to mark read"}
                                </span>
                            </div>
                        );
                    })
                )}
            </section>

            {/* Restock Alerts Section */}
            <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                        <h2 className="text-lg font-bold text-slate-900">Restock Alerts</h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Medicines you are waiting on, paired with their nearest live availability.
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
                        No restock alerts set yet.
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
                                            Check Map
                                        </Link>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>
        </div>
    );
}

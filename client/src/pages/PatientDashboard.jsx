import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { useAuth } from "../contexts/AuthContext";
import { getAlerts, markAlertAsRead } from "../services/alertService";
import { getPatientMedicines, updatePatientMedicine } from "../services/patientService";

const getDaysRemaining = (item) => {
    const dosesPerDay =
        [item.morning_time, item.afternoon_time, item.evening_time].filter(Boolean).length || 1;
    return Math.max(0, Math.floor((item.quantity_remaining || 0) / dosesPerDay));
};

export default function PatientDashboard() {
    const { t } = useTranslation();
    const { user } = useAuth();

    const [medicines, setMedicines] = useState([]);
    const [alerts, setAlerts] = useState([]);
    const [unreadCount, setUnreadCount] = useState(0);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        const loadDashboard = async () => {
            setLoading(true);
            setError("");
            try {
                const [medData, alertData] = await Promise.all([
                    getPatientMedicines(),
                    getAlerts()
                ]);
                setMedicines(medData.medicines || []);
                setAlerts(alertData.alerts || []);
                setUnreadCount(alertData.unread_count || 0);
            } catch (err) {
                setError(err.response?.data?.message || "Failed to load dashboard data.");
            } finally {
                setLoading(false);
            }
        };
        loadDashboard();
    }, []);

    const scheduledMedicines = medicines.filter((m) => m.type === "scheduled");
    const savedMedicines = medicines.filter((m) => m.type !== "scheduled");

    const nextRefillDays =
        scheduledMedicines.length > 0
            ? Math.min(...scheduledMedicines.map(getDaysRemaining))
            : null;

    const handleTakeDose = async (item) => {
        const nextQty = Math.max(0, (item.quantity_remaining || 0) - 1);
        try {
            await updatePatientMedicine(item._id, { quantity_remaining: nextQty });
            setMedicines((prev) =>
                prev.map((m) =>
                    m._id === item._id
                        ? {
                              ...m,
                              quantity_remaining: nextQty,
                              is_low_stock: nextQty <= (m.low_quantity_threshold ?? 5)
                          }
                        : m
                )
            );
        } catch {
            // Keep UI stable if update fails
        }
    };

    const handleMarkRead = async (alertId) => {
        try {
            await markAlertAsRead(alertId);
            setAlerts((prev) =>
                prev.map((a) => (a._id === alertId ? { ...a, is_read: true } : a))
            );
            setUnreadCount((c) => Math.max(0, c - 1));
        } catch {
            // Ignore transient error
        }
    };

    if (loading) {
        return (
            <div className="max-w-6xl mx-auto px-6 py-10 space-y-6">
                <div className="h-8 w-56 bg-slate-200 rounded animate-pulse" />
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
                        {user?.name ? `${user.name} — ${t("patientDash.title")}` : t("patientDash.title")}
                    </h1>
                    <p className="text-sm text-slate-500 mt-1">
                        {t("patientDash.subtitle")}
                    </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                    <Link
                        to="/search"
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition"
                    >
                        {t("patientDash.findMed")}
                    </Link>
                    <Link
                        to="/identify?tab=prescription"
                        className="px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition"
                    >
                        {t("patientDash.scanRx")}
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
                            {t("patientDash.statSaved")}
                        </p>
                        <span className="w-8 h-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M5 5a2 2 0 012-2h10a2 2 0 012 2v16l-7-3.5L5 21V5z" />
                            </svg>
                        </span>
                    </div>
                    <p className="mt-2 text-3xl font-extrabold text-slate-900">
                        {savedMedicines.length}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                        {medicines.length} total in cabinet
                    </p>
                </div>

                <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-[0_10px_28px_rgba(15,23,42,0.06)] hover:shadow-[0_14px_34px_rgba(15,23,42,0.09)] transition">
                    <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                            {t("patientDash.statScheduled")}
                        </p>
                        <span className="w-8 h-8 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </span>
                    </div>
                    <p className="mt-2 text-3xl font-extrabold text-emerald-600">
                        {scheduledMedicines.length}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                        Daily tracked doses
                    </p>
                </div>

                <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-[0_10px_28px_rgba(15,23,42,0.06)] hover:shadow-[0_14px_34px_rgba(15,23,42,0.09)] transition">
                    <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                            {t("patientDash.statAlerts")}
                        </p>
                        <span className="w-8 h-8 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                            </svg>
                        </span>
                    </div>
                    <p className={`mt-2 text-3xl font-extrabold ${unreadCount > 0 ? "text-amber-600" : "text-slate-900"}`}>
                        {unreadCount}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                        {alerts.length} total notifications
                    </p>
                </div>

                <div className="bg-white border border-slate-100 rounded-2xl p-5 shadow-[0_10px_28px_rgba(15,23,42,0.06)] hover:shadow-[0_14px_34px_rgba(15,23,42,0.09)] transition">
                    <div className="flex items-center justify-between">
                        <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                            {t("patientDash.statRefill")}
                        </p>
                        <span className="w-8 h-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                        </span>
                    </div>
                    <p className={`mt-2 text-3xl font-extrabold ${
                        nextRefillDays !== null && nextRefillDays <= 3 ? "text-red-600" : "text-slate-900"
                    }`}>
                        {nextRefillDays !== null ? `${nextRefillDays}d` : "—"}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                        {nextRefillDays !== null ? "Based on daily schedule" : "No active schedule"}
                    </p>
                </div>
            </div>

            {/* Scheduled Medicines */}
            <section className="bg-white border border-slate-100 rounded-2xl p-6 shadow-[0_10px_28px_rgba(15,23,42,0.06)] space-y-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-lg font-bold text-slate-900">{t("patientDash.scheduledTitle")}</h2>
                    <span className="text-xs text-slate-500">
                        Low-stock items are highlighted in red
                    </span>
                </div>

                {scheduledMedicines.length === 0 ? (
                    <p className="text-sm text-slate-500">
                        No scheduled medicines yet. Search a medicine and click &ldquo;Add to My Cabinet&rdquo; to track daily doses.
                    </p>
                ) : (
                    <div className="space-y-3">
                        {scheduledMedicines.map((item) => {
                            const med = item.medicine_id || {};
                            const threshold = item.low_quantity_threshold ?? 5;
                            const isLow = item.is_low_stock || item.quantity_remaining <= threshold;
                            const maxDisplay = Math.max(30, item.quantity_remaining || 0);
                            const pct = Math.min(100, Math.round(((item.quantity_remaining || 0) / maxDisplay) * 100));

                            return (
                                <div
                                    key={item._id}
                                    className={`rounded-xl p-4 border transition space-y-3 ${
                                        isLow
                                            ? "border-red-300 bg-red-50/60"
                                            : "border-slate-200 bg-white"
                                    }`}
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div>
                                            <div className="flex flex-wrap items-center gap-2">
                                                <Link
                                                    to={`/medicines/${med._id}`}
                                                    className="font-bold text-slate-900 hover:text-emerald-600"
                                                >
                                                    {med.name || "Unknown Medicine"}
                                                </Link>
                                                {med.strength && (
                                                    <span className="text-xs font-semibold text-slate-500">
                                                        {med.strength}
                                                    </span>
                                                )}
                                                {isLow && (
                                                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-red-100 text-red-700">
                                                        {t("patientDash.lowStock")}
                                                    </span>
                                                )}
                                            </div>
                                            <div className="mt-1 flex flex-wrap gap-3 text-xs text-slate-500">
                                                {item.morning_time && <span>Morning: {item.morning_time}</span>}
                                                {item.afternoon_time && <span>Afternoon: {item.afternoon_time}</span>}
                                                {item.evening_time && <span>Evening: {item.evening_time}</span>}
                                            </div>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            <button
                                                type="button"
                                                onClick={() => handleTakeDose(item)}
                                                disabled={item.quantity_remaining <= 0}
                                                className="px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 disabled:opacity-40"
                                            >
                                                -1 Dose
                                            </button>
                                            {med._id && (
                                                <Link
                                                    to={`/medicines/${med._id}/availability`}
                                                    className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold text-white transition ${
                                                        isLow
                                                            ? "bg-red-600 hover:bg-red-700"
                                                            : "bg-emerald-600 hover:bg-emerald-700"
                                                    }`}
                                                >
                                                    {t("patientDash.findNearby")}
                                                </Link>
                                            )}
                                        </div>
                                    </div>

                                    {/* Quantity Progress Bar */}
                                    <div className="space-y-1">
                                        <div className="flex justify-between text-xs font-medium">
                                            <span className={isLow ? "text-red-700 font-semibold" : "text-slate-600"}>
                                                {item.quantity_remaining} of {maxDisplay} units left
                                            </span>
                                            <span className="text-slate-400">Alert at ≤ {threshold}</span>
                                        </div>
                                        <div className="w-full h-2.5 rounded-full bg-slate-200 overflow-hidden">
                                            <div
                                                className={`h-full rounded-full transition-all ${
                                                    isLow ? "bg-red-500" : "bg-emerald-500"
                                                }`}
                                                style={{ width: `${pct}%` }}
                                            />
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}
            </section>

            {/* Saved Medicines & Recent Alerts Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Saved Medicines */}
                <section className="bg-white border border-slate-100 rounded-2xl p-6 shadow-[0_10px_28px_rgba(15,23,42,0.06)] space-y-4">
                    <h2 className="text-lg font-bold text-slate-900">{t("patientDash.savedTitle")}</h2>

                    {savedMedicines.length === 0 ? (
                        <p className="text-sm text-slate-500">
                            No saved medicines yet. Save medicines from search or prescription scans for quick access.
                        </p>
                    ) : (
                        <div className="space-y-3">
                            {savedMedicines.map((item) => {
                                const med = item.medicine_id || {};
                                return (
                                    <div
                                        key={item._id}
                                        className="border border-slate-200 rounded-xl p-4 flex items-center justify-between gap-3"
                                    >
                                        <div>
                                            <Link
                                                to={`/medicines/${med._id}`}
                                                className="font-semibold text-slate-900 hover:text-emerald-600"
                                            >
                                                {med.name || "Unknown Medicine"}
                                            </Link>
                                            <p className="text-xs text-slate-500 mt-0.5">
                                                {med.generic_name || item.type}
                                                {item.notes ? ` · ${item.notes}` : ""}
                                            </p>
                                        </div>
                                        {med._id && (
                                            <Link
                                                to={`/medicines/${med._id}/availability`}
                                                className="shrink-0 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold transition"
                                            >
                                                {t("patientDash.findNow")}
                                            </Link>
                                        )}
                                    </div>
                                );
                            })}
                        </div>
                    )}
                </section>

                {/* Recent Alerts */}
                <section className="bg-white border border-slate-100 rounded-2xl p-6 shadow-[0_10px_28px_rgba(15,23,42,0.06)] space-y-4">
                    <div className="flex items-center justify-between">
                        <h2 className="text-lg font-bold text-slate-900">{t("patientDash.recentAlerts")}</h2>
                        <Link to="/alerts" className="text-xs font-semibold text-emerald-600 hover:underline">
                            {t("patientDash.viewAll")}
                        </Link>
                    </div>

                    {alerts.length === 0 ? (
                        <p className="text-sm text-slate-500">
                            You&apos;re all caught up — no alerts right now.
                        </p>
                    ) : (
                        <div className="space-y-3">
                            {alerts.slice(0, 5).map((alert) => (
                                <div
                                    key={alert._id}
                                    className={`rounded-xl p-4 border flex items-start justify-between gap-3 ${
                                        alert.is_read
                                            ? "border-slate-200 bg-white"
                                            : "border-amber-200 bg-amber-50/60"
                                    }`}
                                >
                                    <div className="space-y-1">
                                        <p className="text-sm text-slate-800 font-medium">
                                            {alert.message}
                                        </p>
                                        <p className="text-xs text-slate-400">
                                            {new Date(alert.createdAt).toLocaleString()}
                                        </p>
                                    </div>

                                    {!alert.is_read && (
                                        <button
                                            type="button"
                                            onClick={() => handleMarkRead(alert._id)}
                                            className="shrink-0 px-2.5 py-1 rounded-lg bg-white border border-amber-300 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                                        >
                                            Mark read
                                        </button>
                                    )}
                                </div>
                            ))}
                        </div>
                    )}
                </section>
            </div>
        </div>
    );
}

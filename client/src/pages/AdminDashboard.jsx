import { useEffect, useState } from "react";
import { searchMedicines } from "../services/medicineService";
import {
    addMedicine,
    approvePendingMedicine,
    deleteMedicine,
    deletePharmacy,
    deleteUser,
    getAdminOverview,
    getAllPharmacies,
    getAllUsers,
    getPendingInteractions,
    getPendingMedicines,
    getPendingPharmacies,
    verifyInteraction,
    verifyPharmacy
} from "../services/adminService";

export default function AdminDashboard() {
    const [tab, setTab] = useState("approvals");
    const [counts, setCounts] = useState({});
    const [pendingPharmacies, setPendingPharmacies] = useState([]);
    const [pendingMedicines, setPendingMedicines] = useState([]);
    const [pendingInteractions, setPendingInteractions] = useState([]);
    const [users, setUsers] = useState([]);
    const [pharmacies, setPharmacies] = useState([]);
    const [medicines, setMedicines] = useState([]);
    const [medQuery, setMedQuery] = useState("");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [newMed, setNewMed] = useState({
        name: "",
        generic_name: "",
        category: "Pain Relief",
        dosage_form: "Tablet",
        strength: "",
        manufacturer: "",
        prescription_required: false
    });

    const loadAll = async () => {
        setLoading(true);
        setError("");
        try {
            const [ov, pp, pm, pi, us, ph, ms] = await Promise.all([
                getAdminOverview(),
                getPendingPharmacies(),
                getPendingMedicines(),
                getPendingInteractions(),
                getAllUsers(),
                getAllPharmacies(),
                searchMedicines(medQuery.trim() || "a")
            ]);
            setCounts(ov.counts || {});
            setPendingPharmacies(pp.pending_pharmacies || []);
            setPendingMedicines(pm.pending_medicines || []);
            setPendingInteractions(pi.pending_interactions || []);
            setUsers(us.users || []);
            setPharmacies(ph.pharmacies || []);
            setMedicines(ms.local_results?.data || []);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load admin dashboard.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
    }, []);

    const handleVerifyPharmacy = async (pharmacyUserId, approve) => {
        setMessage("");
        setError("");
        try {
            await verifyPharmacy(pharmacyUserId, approve);
            setMessage(approve ? "Pharmacy approved!" : "Pharmacy verification revoked.");
            await loadAll();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to update pharmacy verification.");
        }
    };

    const handleApprovePendingMed = async (id, action) => {
        setMessage("");
        try {
            await approvePendingMedicine(id, action);
            setMessage(`Pending medicine ${action}d.`);
            await loadAll();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to process pending medicine.");
        }
    };

    const handleVerifyInteraction = async (id, severity) => {
        setMessage("");
        try {
            await verifyInteraction(id, severity);
            setMessage("Drug interaction verified.");
            await loadAll();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to verify interaction.");
        }
    };

    const handleDeleteUser = async (u) => {
        if (!window.confirm(`Delete user ${u.email}?`)) return;
        try {
            const res = await deleteUser(u._id);
            setMessage(res.message);
            await loadAll();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to delete user.");
        }
    };

    const handleDeletePharmacy = async (p) => {
        if (!window.confirm(`Delete pharmacy "${p.name}" and its inventory?`)) return;
        try {
            const res = await deletePharmacy(p._id);
            setMessage(res.message);
            await loadAll();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to delete pharmacy.");
        }
    };

    const handleAddMedicine = async (e) => {
        e.preventDefault();
        setMessage("");
        setError("");
        try {
            await addMedicine(newMed);
            setNewMed({
                name: "",
                generic_name: "",
                category: "Pain Relief",
                dosage_form: "Tablet",
                strength: "",
                manufacturer: "",
                prescription_required: false
            });
            setMessage("Medicine added to global catalog.");
            await loadAll();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to add medicine.");
        }
    };

    const handleDeleteMedicine = async (m) => {
        if (!window.confirm(`Delete medicine "${m.name}" from catalog & all inventories?`)) return;
        try {
            const res = await deleteMedicine(m._id);
            setMessage(res.message);
            await loadAll();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to delete medicine.");
        }
    };

    return (
        <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <span className="inline-block px-2.5 py-0.5 text-xs font-bold uppercase rounded-full bg-slate-900 text-white">
                        Super Admin Control Center
                    </span>
                    <h1 className="text-3xl font-extrabold text-slate-900 mt-1">Admin Dashboard</h1>
                    <p className="text-sm text-slate-500">
                        Full access to approve pharmacies, manage patients &amp; pharmacists, and edit the medicine catalog.
                    </p>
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

            {/* Overview Cards */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                {[
                    { label: "Patients", val: counts.patients ?? 0 },
                    { label: "Pharmacists", val: counts.pharmacists ?? 0 },
                    { label: "Pharmacies", val: counts.pharmacies ?? 0 },
                    { label: "Medicines", val: counts.medicines ?? 0 },
                    { label: "Pending Stores", val: counts.pending_pharmacies ?? 0 },
                    { label: "Pending AI Meds", val: counts.pending_medicines ?? 0 }
                ].map((c) => (
                    <div key={c.label} className="bg-white border border-slate-100 rounded-2xl p-4 shadow-[0_10px_28px_rgba(15,23,42,0.06)] hover:shadow-[0_14px_34px_rgba(15,23,42,0.09)] transition">
                        <p className="text-[11px] font-semibold uppercase text-slate-500">{c.label}</p>
                        <p className="text-2xl font-extrabold text-slate-900 mt-1">{c.val}</p>
                    </div>
                ))}
            </div>

            {/* Tabs */}
            <div className="flex flex-wrap gap-2 bg-slate-100 p-1.5 rounded-xl border border-slate-200 w-fit">
                {[
                    { key: "approvals", label: `Approvals (${pendingPharmacies.length + pendingMedicines.length + pendingInteractions.length})` },
                    { key: "users", label: `Users (${users.length})` },
                    { key: "pharmacies", label: `Pharmacies (${pharmacies.length})` },
                    { key: "medicines", label: "Medicine Catalog" }
                ].map((t) => (
                    <button
                        key={t.key}
                        type="button"
                        onClick={() => setTab(t.key)}
                        className={`px-4 py-2 rounded-lg text-xs font-semibold transition ${
                            tab === t.key ? "bg-white text-slate-900 shadow-sm" : "text-slate-600 hover:text-slate-900"
                        }`}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {loading ? (
                <div className="h-44 bg-white border border-slate-200 rounded-2xl animate-pulse" />
            ) : (
                <>
                    {tab === "approvals" && (
                        <div className="space-y-6">
                            {/* Pending Pharmacies */}
                            <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3">
                                <h2 className="text-lg font-bold text-slate-900">
                                    Pending Pharmacy Verifications ({pendingPharmacies.length})
                                </h2>
                                {pendingPharmacies.length === 0 ? (
                                    <p className="text-sm text-slate-500">No pharmacies awaiting approval.</p>
                                ) : (
                                    pendingPharmacies.map((entry) => (
                                        <div key={entry._id} className="border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                                            <div className="space-y-1">
                                                <p className="font-bold text-slate-900">
                                                    {entry.pharmacy_id?.name} ({entry.pharmacy_id?.city})
                                                </p>
                                                <p className="text-xs text-slate-600">
                                                    Owner: {entry.user_id?.name} ({entry.user_id?.email}) · License: {entry.pharmacy_id?.license_no}
                                                </p>
                                                {entry.pre_screen && (
                                                    <p className="text-xs text-emerald-700 font-medium">
                                                        AI Pre-Screen: Risk {entry.pre_screen.risk_level} · {entry.pre_screen.checks_passed?.join(", ")}
                                                    </p>
                                                )}
                                            </div>
                                            <div className="flex gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => handleVerifyPharmacy(entry._id, true)}
                                                    className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                                                >
                                                    ✓ Approve
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </section>

                            {/* Pending AI Medicines */}
                            <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3">
                                <h2 className="text-lg font-bold text-slate-900">
                                    Pending AI-Enriched Medicines ({pendingMedicines.length})
                                </h2>
                                {pendingMedicines.length === 0 ? (
                                    <p className="text-sm text-slate-500">No pending medicines.</p>
                                ) : (
                                    pendingMedicines.map((pm) => (
                                        <div key={pm._id} className="border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                                            <div>
                                                <p className="font-bold text-slate-900">{pm.detected_name}</p>
                                                <p className="text-xs text-slate-500">
                                                    Suggested Generic: {pm.suggested_generic_name || "N/A"} · Confidence: {pm.ai_confidence}%
                                                </p>
                                            </div>
                                            <div className="flex gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => handleApprovePendingMed(pm._id, "approve")}
                                                    className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                                                >
                                                    Approve
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => handleApprovePendingMed(pm._id, "reject")}
                                                    className="px-3.5 py-1.5 rounded-lg bg-red-50 text-red-600 text-xs font-semibold"
                                                >
                                                    Reject
                                                </button>
                                            </div>
                                        </div>
                                    ))
                                )}
                            </section>

                            {/* Pending Drug Interactions */}
                            <section className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3">
                                <h2 className="text-lg font-bold text-slate-900">
                                    Flagged Drug Interactions ({pendingInteractions.length})
                                </h2>
                                {pendingInteractions.length === 0 ? (
                                    <p className="text-sm text-slate-500">No flagged interactions.</p>
                                ) : (
                                    pendingInteractions.map((inter) => (
                                        <div key={inter._id} className="border border-slate-200 rounded-xl p-4 flex flex-wrap items-center justify-between gap-4">
                                            <div>
                                                <p className="font-bold text-slate-900">
                                                    {inter.drug_a} + {inter.drug_b} ({inter.severity})
                                                </p>
                                                <p className="text-xs text-slate-500">{inter.description}</p>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => handleVerifyInteraction(inter._id, inter.severity)}
                                                className="px-3.5 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold"
                                            >
                                                Verify
                                            </button>
                                        </div>
                                    ))
                                )}
                            </section>
                        </div>
                    )}

                    {tab === "users" && (
                        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                                        <tr>
                                            <th className="py-3 px-4">Name</th>
                                            <th className="py-3 px-4">Email</th>
                                            <th className="py-3 px-4">Role</th>
                                            <th className="py-3 px-4 text-right">Action</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {users.map((u) => (
                                            <tr key={u._id}>
                                                <td className="py-3 px-4 font-semibold text-slate-900">{u.name}</td>
                                                <td className="py-3 px-4 text-slate-600">{u.email}</td>
                                                <td className="py-3 px-4">
                                                    <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase bg-slate-100 text-slate-700">
                                                        {u.role}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4 text-right">
                                                    {u.role !== "admin" && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDeleteUser(u)}
                                                            className="px-3 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold"
                                                        >
                                                            Remove
                                                        </button>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {tab === "pharmacies" && (
                        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-sm">
                            <div className="overflow-x-auto">
                                <table className="w-full text-left text-sm">
                                    <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                                        <tr>
                                            <th className="py-3 px-4">Pharmacy</th>
                                            <th className="py-3 px-4">City / License</th>
                                            <th className="py-3 px-4">Status</th>
                                            <th className="py-3 px-4 text-right">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100">
                                        {pharmacies.map((p) => (
                                            <tr key={p._id}>
                                                <td className="py-3 px-4 font-semibold text-slate-900">{p.name}</td>
                                                <td className="py-3 px-4 text-xs text-slate-600">
                                                    {p.city} · {p.license_no}
                                                </td>
                                                <td className="py-3 px-4">
                                                    <span
                                                        className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${
                                                            p.is_verified ? "bg-emerald-100 text-emerald-800" : "bg-amber-100 text-amber-800"
                                                        }`}
                                                    >
                                                        {p.is_verified ? "Verified" : "Pending"}
                                                    </span>
                                                </td>
                                                <td className="py-3 px-4 text-right space-x-2">
                                                    {p.pharmacy_user_id && (
                                                        <button
                                                            type="button"
                                                            onClick={() => handleVerifyPharmacy(p.pharmacy_user_id, !p.is_verified)}
                                                            className="px-3 py-1 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700"
                                                        >
                                                            {p.is_verified ? "Revoke" : "Approve"}
                                                        </button>
                                                    )}
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDeletePharmacy(p)}
                                                        className="px-3 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold"
                                                    >
                                                        Remove
                                                    </button>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}

                    {tab === "medicines" && (
                        <div className="space-y-6">
                            {/* Add Medicine Form */}
                            <form onSubmit={handleAddMedicine} className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                                <h2 className="text-lg font-bold text-slate-900">+ Add Medicine to Global Catalog</h2>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                                    <input
                                        type="text"
                                        required
                                        placeholder="Name * (e.g., Dolo 650)"
                                        value={newMed.name}
                                        onChange={(e) => setNewMed((p) => ({ ...p, name: e.target.value }))}
                                        className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                                    />
                                    <input
                                        type="text"
                                        placeholder="Generic Name (e.g., Paracetamol)"
                                        value={newMed.generic_name}
                                        onChange={(e) => setNewMed((p) => ({ ...p, generic_name: e.target.value }))}
                                        className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                                    />
                                    <input
                                        type="text"
                                        required
                                        placeholder="Dosage Form * (Tablet/Syrup)"
                                        value={newMed.dosage_form}
                                        onChange={(e) => setNewMed((p) => ({ ...p, dosage_form: e.target.value }))}
                                        className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                                    />
                                    <input
                                        type="text"
                                        placeholder="Strength (e.g., 650mg)"
                                        value={newMed.strength}
                                        onChange={(e) => setNewMed((p) => ({ ...p, strength: e.target.value }))}
                                        className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                                    />
                                    <input
                                        type="text"
                                        placeholder="Category (e.g., Pain Relief)"
                                        value={newMed.category}
                                        onChange={(e) => setNewMed((p) => ({ ...p, category: e.target.value }))}
                                        className="px-3 py-2 rounded-xl border border-slate-300 text-sm"
                                    />
                                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 px-2">
                                        <input
                                            type="checkbox"
                                            checked={newMed.prescription_required}
                                            onChange={(e) => setNewMed((p) => ({ ...p, prescription_required: e.target.checked }))}
                                        />
                                        Prescription Required
                                    </label>
                                </div>
                                <button
                                    type="submit"
                                    className="px-5 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
                                >
                                    Add Medicine
                                </button>
                            </form>

                            {/* Catalog Search & List */}
                            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <h2 className="text-lg font-bold text-slate-900">Catalog Medicines</h2>
                                    <div className="flex gap-2">
                                        <input
                                            type="text"
                                            value={medQuery}
                                            onChange={(e) => setMedQuery(e.target.value)}
                                            placeholder="Search catalog..."
                                            className="px-3 py-1.5 rounded-xl border border-slate-300 text-sm"
                                        />
                                        <button
                                            type="button"
                                            onClick={loadAll}
                                            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 text-white text-xs font-semibold"
                                        >
                                            Search
                                        </button>
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    {medicines.map((m) => (
                                        <div key={m._id} className="border border-slate-200 rounded-xl p-3 flex items-center justify-between gap-3">
                                            <div>
                                                <span className="font-bold text-slate-900">{m.name}</span>{" "}
                                                <span className="text-xs text-slate-500">
                                                    {m.strength || ""} · {m.generic_name || ""}
                                                </span>
                                            </div>
                                            <button
                                                type="button"
                                                onClick={() => handleDeleteMedicine(m)}
                                                className="px-3 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold"
                                            >
                                                Delete
                                            </button>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>
                    )}
                </>
            )}
        </div>
    );
}

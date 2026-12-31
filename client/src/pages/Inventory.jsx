import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { searchMedicines } from "../services/medicineService";
import {
    addInventoryItem,
    deleteInventoryItem,
    getInventory,
    updateInventoryItem
} from "../services/pharmacyService";

const STATUS_BADGE = {
    in_stock: "bg-emerald-100 text-emerald-800",
    low_stock: "bg-amber-100 text-amber-800",
    out_of_stock: "bg-red-100 text-red-700"
};

const STATUS_ORDER = { out_of_stock: 0, low_stock: 1, in_stock: 2 };

export default function Inventory() {
    const { t } = useTranslation();
    const [inventory, setInventory] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    // Search & sort
    const [searchQuery, setSearchQuery] = useState("");
    const [sortBy, setSortBy] = useState("name");

    // Inline editing state
    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({
        stock_status: "in_stock",
        quantity_in_stock: 0,
        price: 0,
        expiry_date: ""
    });

    // Bulk selection state (stores medicine_id._id)
    const [selectedIds, setSelectedIds] = useState([]);
    const [bulkStatus, setBulkStatus] = useState("in_stock");
    const [bulkUpdating, setBulkUpdating] = useState(false);

    // Add New Medicine modal state
    const [showAddModal, setShowAddModal] = useState(false);
    const [catalogQuery, setCatalogQuery] = useState("");
    const [catalogResults, setCatalogResults] = useState([]);
    const [selectedCatalogMed, setSelectedCatalogMed] = useState(null);
    const [addForm, setAddForm] = useState({
        quantity_in_stock: 50,
        price: 25,
        expiry_date: "",
        low_stock_threshold: 30
    });
    const [adding, setAdding] = useState(false);

    const loadInventory = async () => {
        setLoading(true);
        setError("");
        try {
            const data = await getInventory();
            setInventory(data.inventory || []);
        } catch (err) {
            setError(err.response?.data?.message || "Failed to load inventory.");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadInventory();
    }, []);

    // Search medicine catalog inside Add modal
    useEffect(() => {
        if (!showAddModal || !catalogQuery.trim()) {
            setCatalogResults([]);
            return;
        }
        let active = true;
        const timer = setTimeout(async () => {
            try {
                const data = await searchMedicines(catalogQuery.trim());
                if (active) setCatalogResults(data.medicines || []);
            } catch {
                if (active) setCatalogResults([]);
            }
        }, 250);
        return () => {
            active = false;
            clearTimeout(timer);
        };
    }, [catalogQuery, showAddModal]);

    const startEdit = (item) => {
        const medId = item.medicine_id?._id;
        setEditingId(medId);
        setEditForm({
            stock_status: item.stock_status || "in_stock",
            quantity_in_stock: item.quantity_in_stock ?? 0,
            price: item.price ?? 0,
            expiry_date: item.expiry_date ? item.expiry_date.slice(0, 10) : ""
        });
    };

    const buildStatusPayload = (status, qty, threshold = 30) => {
        const parsedQty = Number(qty);
        if (status === "out_of_stock") {
            return { stock_status: "out_of_stock", is_available: false, quantity_in_stock: 0 };
        }
        if (status === "low_stock") {
            return {
                stock_status: "low_stock",
                is_available: true,
                quantity_in_stock: Math.min(Math.max(1, parsedQty || 10), threshold)
            };
        }
        return {
            stock_status: "in_stock",
            is_available: true,
            quantity_in_stock: Math.max(parsedQty, threshold + 1)
        };
    };

    const handleSaveEdit = async (item) => {
        const medId = item.medicine_id?._id;
        if (!medId) return;
        setError("");
        setMessage("");
        try {
            const payload = {
                ...buildStatusPayload(editForm.stock_status, editForm.quantity_in_stock, item.low_stock_threshold ?? 30),
                price: Number(editForm.price),
                expiry_date: editForm.expiry_date || undefined
            };
            await updateInventoryItem(medId, payload);
            setEditingId(null);
            setMessage(`Updated ${item.medicine_id?.name || "medicine"}.`);
            await loadInventory();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to update inventory item.");
        }
    };

    const handleDelete = async (item) => {
        const medId = item.medicine_id?._id;
        if (!medId) return;
        if (!window.confirm(`Remove ${item.medicine_id?.name || "this medicine"} from inventory?`)) return;

        setError("");
        setMessage("");
        try {
            await deleteInventoryItem(medId);
            setSelectedIds((prev) => prev.filter((id) => id !== medId));
            setMessage(`Removed ${item.medicine_id?.name || "medicine"} from inventory.`);
            await loadInventory();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to delete item.");
        }
    };

    const handleToggleSelect = (medId) => {
        setSelectedIds((prev) =>
            prev.includes(medId) ? prev.filter((id) => id !== medId) : [...prev, medId]
        );
    };

    const handleBulkUpdate = async () => {
        if (selectedIds.length === 0) return;
        setBulkUpdating(true);
        setError("");
        setMessage("");
        try {
            await Promise.all(
                selectedIds.map((medId) => {
                    const row = inventory.find((i) => i.medicine_id?._id === medId);
                    const payload = buildStatusPayload(
                        bulkStatus,
                        row?.quantity_in_stock ?? 20,
                        row?.low_stock_threshold ?? 30
                    );
                    return updateInventoryItem(medId, payload);
                })
            );
            setMessage(`Updated ${selectedIds.length} item(s) to ${bulkStatus.replace("_", " ")}.`);
            setSelectedIds([]);
            await loadInventory();
        } catch (err) {
            setError(err.response?.data?.message || "Bulk update failed.");
        } finally {
            setBulkUpdating(false);
        }
    };

    const handleAddSubmit = async (e) => {
        e.preventDefault();
        if (!selectedCatalogMed?._id) {
            setError("Please search and select a medicine from the catalog.");
            return;
        }
        setAdding(true);
        setError("");
        setMessage("");
        try {
            await addInventoryItem({
                medicine_id: selectedCatalogMed._id,
                quantity_in_stock: Number(addForm.quantity_in_stock),
                price: Number(addForm.price),
                expiry_date: addForm.expiry_date,
                low_stock_threshold: Number(addForm.low_stock_threshold)
            });
            setShowAddModal(false);
            setSelectedCatalogMed(null);
            setCatalogQuery("");
            setMessage(`Added ${selectedCatalogMed.name} to inventory.`);
            await loadInventory();
        } catch (err) {
            setError(err.response?.data?.message || "Failed to add medicine.");
        } finally {
            setAdding(false);
        }
    };

    const filteredAndSorted = inventory
        .filter((item) => {
            if (!searchQuery.trim()) return true;
            const q = searchQuery.toLowerCase();
            return (
                item.medicine_id?.name?.toLowerCase().includes(q) ||
                item.medicine_id?.generic_name?.toLowerCase().includes(q)
            );
        })
        .sort((a, b) => {
            if (sortBy === "status") {
                return (STATUS_ORDER[a.stock_status] ?? 9) - (STATUS_ORDER[b.stock_status] ?? 9);
            }
            if (sortBy === "expiry") {
                return new Date(a.expiry_date || "2099-01-01") - new Date(b.expiry_date || "2099-01-01");
            }
            return (a.medicine_id?.name || "").localeCompare(b.medicine_id?.name || "");
        });

    const visibleIds = filteredAndSorted.map((i) => i.medicine_id?._id).filter(Boolean);
    const allVisibleSelected =
        visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));

    return (
        <div className="max-w-6xl mx-auto px-6 py-8 space-y-6">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900">{t("pharmacy.inventoryTitle")}</h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Search, sort, edit inline, or bulk-update stock across your store.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                    <Link
                        to="/pharmacy/inventory/bulk"
                        className="px-4 py-2.5 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition"
                    >
                        {t("pharmacy.bulkCsv")}
                    </Link>
                    <button
                        type="button"
                        onClick={() => setShowAddModal(true)}
                        className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition"
                    >
                        {t("pharmacy.addNewMed")}
                    </button>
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

            {/* Search, Sort & Bulk Action Toolbar */}
            <div className="bg-white border border-slate-200 rounded-2xl p-4 shadow-sm flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3 flex-1 min-w-0">
                    <input
                        type="text"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        placeholder="Search inventory by name or generic..."
                        className="w-full sm:w-72 px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    />

                    <select
                        value={sortBy}
                        onChange={(e) => setSortBy(e.target.value)}
                        className="px-3.5 py-2 rounded-xl border border-slate-300 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
                    >
                        <option value="name">Sort: Name (A–Z)</option>
                        <option value="status">Sort: Stock Status</option>
                        <option value="expiry">Sort: Expiry Date</option>
                    </select>
                </div>

                {selectedIds.length > 0 && (
                    <div className="flex flex-wrap items-center gap-2 bg-emerald-50 border border-emerald-200 px-3 py-1.5 rounded-xl">
                        <span className="text-xs font-bold text-emerald-900">
                            {selectedIds.length} selected:
                        </span>
                        <select
                            value={bulkStatus}
                            onChange={(e) => setBulkStatus(e.target.value)}
                            className="px-2.5 py-1 rounded-lg border border-emerald-300 text-xs bg-white font-semibold"
                        >
                            <option value="in_stock">Available</option>
                            <option value="low_stock">Low Stock</option>
                            <option value="out_of_stock">Out of Stock</option>
                        </select>
                        <button
                            type="button"
                            disabled={bulkUpdating}
                            onClick={handleBulkUpdate}
                            className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold disabled:opacity-60"
                        >
                            {bulkUpdating ? "Updating..." : "Apply"}
                        </button>
                    </div>
                )}
            </div>

            {/* Inventory Table */}
            <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
                {loading ? (
                    <div className="p-6 space-y-3">
                        {[1, 2, 3, 4].map((n) => (
                            <div key={n} className="h-12 bg-slate-100 rounded-xl animate-pulse" />
                        ))}
                    </div>
                ) : filteredAndSorted.length === 0 ? (
                    <div className="p-8 text-center text-sm text-slate-500">
                        No matching inventory items found.
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                                <tr>
                                    <th className="py-3 px-4">
                                        <input
                                            type="checkbox"
                                            checked={allVisibleSelected}
                                            onChange={() =>
                                                setSelectedIds(allVisibleSelected ? [] : visibleIds)
                                            }
                                        />
                                    </th>
                                    <th className="py-3 px-4">Medicine</th>
                                    <th className="py-3 px-4">Status</th>
                                    <th className="py-3 px-4">Quantity</th>
                                    <th className="py-3 px-4">Price (₹)</th>
                                    <th className="py-3 px-4">Expiry Date</th>
                                    <th className="py-3 px-4 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {filteredAndSorted.map((item) => {
                                    const med = item.medicine_id || {};
                                    const medId = med._id;
                                    const isEditing = editingId === medId;
                                    const badgeStyle =
                                        STATUS_BADGE[item.stock_status] || STATUS_BADGE.out_of_stock;

                                    return (
                                        <tr key={item._id} className="hover:bg-slate-50/70">
                                            <td className="py-3.5 px-4">
                                                <input
                                                    type="checkbox"
                                                    checked={selectedIds.includes(medId)}
                                                    onChange={() => handleToggleSelect(medId)}
                                                />
                                            </td>

                                            <td className="py-3.5 px-4">
                                                <div className="font-bold text-slate-900">
                                                    {med.name || "Unknown"}
                                                </div>
                                                <div className="text-xs text-slate-500">
                                                    {med.generic_name || ""} {med.strength ? `· ${med.strength}` : ""}
                                                </div>
                                            </td>

                                            <td className="py-3.5 px-4">
                                                {isEditing ? (
                                                    <select
                                                        value={editForm.stock_status}
                                                        onChange={(e) =>
                                                            setEditForm((p) => ({
                                                                ...p,
                                                                stock_status: e.target.value
                                                            }))
                                                        }
                                                        className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs bg-white"
                                                    >
                                                        <option value="in_stock">In Stock</option>
                                                        <option value="low_stock">Low Stock</option>
                                                        <option value="out_of_stock">Out of Stock</option>
                                                    </select>
                                                ) : (
                                                    <span
                                                        className={`px-2.5 py-1 rounded-full text-xs font-semibold uppercase ${badgeStyle}`}
                                                    >
                                                        {item.stock_status?.replace("_", " ")}
                                                    </span>
                                                )}
                                            </td>

                                            <td className="py-3.5 px-4">
                                                {isEditing ? (
                                                    <input
                                                        type="number"
                                                        min={0}
                                                        value={editForm.quantity_in_stock}
                                                        onChange={(e) =>
                                                            setEditForm((p) => ({
                                                                ...p,
                                                                quantity_in_stock: e.target.value
                                                            }))
                                                        }
                                                        className="w-20 px-2.5 py-1 rounded-lg border border-slate-300 text-xs"
                                                    />
                                                ) : (
                                                    <span className="font-semibold text-slate-800">
                                                        {item.quantity_in_stock}
                                                    </span>
                                                )}
                                            </td>

                                            <td className="py-3.5 px-4">
                                                {isEditing ? (
                                                    <input
                                                        type="number"
                                                        min={0}
                                                        step="0.5"
                                                        value={editForm.price}
                                                        onChange={(e) =>
                                                            setEditForm((p) => ({
                                                                ...p,
                                                                price: e.target.value
                                                            }))
                                                        }
                                                        className="w-20 px-2.5 py-1 rounded-lg border border-slate-300 text-xs"
                                                    />
                                                ) : (
                                                    <span>₹{item.price}</span>
                                                )}
                                            </td>

                                            <td className="py-3.5 px-4">
                                                {isEditing ? (
                                                    <input
                                                        type="date"
                                                        value={editForm.expiry_date}
                                                        onChange={(e) =>
                                                            setEditForm((p) => ({
                                                                ...p,
                                                                expiry_date: e.target.value
                                                            }))
                                                        }
                                                        className="px-2.5 py-1 rounded-lg border border-slate-300 text-xs"
                                                    />
                                                ) : (
                                                    <span className="text-xs text-slate-600">
                                                        {item.expiry_date
                                                            ? new Date(item.expiry_date).toLocaleDateString()
                                                            : "N/A"}
                                                    </span>
                                                )}
                                            </td>

                                            <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                                                {isEditing ? (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleSaveEdit(item)}
                                                            className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                                                        >
                                                            Save
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => setEditingId(null)}
                                                            className="px-3 py-1 rounded-lg border border-slate-300 text-slate-600 text-xs font-semibold"
                                                        >
                                                            Cancel
                                                        </button>
                                                    </>
                                                ) : (
                                                    <>
                                                        <button
                                                            type="button"
                                                            onClick={() => startEdit(item)}
                                                            className="px-3 py-1 rounded-lg border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-semibold"
                                                        >
                                                            Edit
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDelete(item)}
                                                            className="px-3 py-1 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 text-xs font-semibold"
                                                        >
                                                            Delete
                                                        </button>
                                                    </>
                                                )}
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* Add New Medicine Modal */}
            {showAddModal && (
                <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
                    <div className="bg-white rounded-2xl max-w-lg w-full p-6 space-y-4 shadow-xl">
                        <div className="flex items-center justify-between">
                            <h2 className="text-lg font-bold text-slate-900">Add Medicine to Inventory</h2>
                            <button
                                type="button"
                                onClick={() => setShowAddModal(false)}
                                className="text-slate-400 hover:text-slate-700 font-bold"
                            >
                                ✕
                            </button>
                        </div>

                        <form onSubmit={handleAddSubmit} className="space-y-4">
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Search Medicine Catalog *
                                </label>
                                <input
                                    type="text"
                                    value={catalogQuery}
                                    onChange={(e) => {
                                        setCatalogQuery(e.target.value);
                                        setSelectedCatalogMed(null);
                                    }}
                                    placeholder="Type medicine name (e.g., Paracetamol, Metformin)..."
                                    className="w-full px-3.5 py-2 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />

                                {selectedCatalogMed ? (
                                    <div className="mt-2 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-900 flex justify-between">
                                        <span>Selected: {selectedCatalogMed.name} {selectedCatalogMed.strength || ""}</span>
                                        <button
                                            type="button"
                                            onClick={() => setSelectedCatalogMed(null)}
                                            className="underline"
                                        >
                                            Change
                                        </button>
                                    </div>
                                ) : (
                                    catalogResults.length > 0 && (
                                        <div className="mt-2 max-h-36 overflow-y-auto border border-slate-200 rounded-xl divide-y divide-slate-100">
                                            {catalogResults.map((m) => (
                                                <button
                                                    key={m._id}
                                                    type="button"
                                                    onClick={() => {
                                                        setSelectedCatalogMed(m);
                                                        setCatalogQuery(m.name);
                                                    }}
                                                    className="w-full text-left px-3 py-2 text-xs hover:bg-emerald-50 flex justify-between"
                                                >
                                                    <span className="font-semibold text-slate-800">
                                                        {m.name} {m.strength || ""}
                                                    </span>
                                                    <span className="text-slate-400">{m.generic_name}</span>
                                                </button>
                                            ))}
                                        </div>
                                    )
                                )}
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Initial Quantity *
                                    </label>
                                    <input
                                        type="number"
                                        min={0}
                                        required
                                        value={addForm.quantity_in_stock}
                                        onChange={(e) =>
                                            setAddForm((p) => ({ ...p, quantity_in_stock: e.target.value }))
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
                                        value={addForm.price}
                                        onChange={(e) =>
                                            setAddForm((p) => ({ ...p, price: e.target.value }))
                                        }
                                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-3">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Expiry Date *
                                    </label>
                                    <input
                                        type="date"
                                        required
                                        value={addForm.expiry_date}
                                        onChange={(e) =>
                                            setAddForm((p) => ({ ...p, expiry_date: e.target.value }))
                                        }
                                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Low Stock Threshold
                                    </label>
                                    <input
                                        type="number"
                                        min={1}
                                        value={addForm.low_stock_threshold}
                                        onChange={(e) =>
                                            setAddForm((p) => ({ ...p, low_stock_threshold: e.target.value }))
                                        }
                                        className="w-full px-3 py-2 rounded-xl border border-slate-300 text-sm"
                                    />
                                </div>
                            </div>

                            <div className="flex justify-end gap-2 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setShowAddModal(false)}
                                    className="px-4 py-2 rounded-xl border border-slate-300 text-sm text-slate-700"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={adding}
                                    className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold disabled:opacity-60"
                                >
                                    {adding ? "Adding..." : "Add to Inventory"}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
}

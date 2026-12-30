import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Papa from "papaparse";
import { bulkUploadInventory } from "../services/pharmacyService";

const SAMPLE_CSV = [
    "medicine_name,stock_status,quantity",
    "Paracetamol,in_stock,100",
    "Metformin,low_stock,15",
    "Ibuprofen,out_of_stock,0"
].join("\n");

export default function BulkCsvUpload() {
    const { t } = useTranslation();
    const fileInputRef = useRef(null);

    const [csvFile, setCsvFile] = useState(null);
    const [previewRows, setPreviewRows] = useState([]);
    const [parseError, setParseError] = useState("");
    const [uploading, setUploading] = useState(false);
    const [uploadResult, setUploadResult] = useState(null);
    const [serverError, setServerError] = useState("");

    const handleDownloadTemplate = () => {
        const blob = new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "medifind_inventory_template.csv";
        a.click();
        URL.revokeObjectURL(url);
    };

    const handleFileChange = (e) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setParseError("");
        setServerError("");
        setUploadResult(null);
        setPreviewRows([]);

        if (!file.name.toLowerCase().endsWith(".csv")) {
            setParseError("Please select a valid .csv file.");
            setCsvFile(null);
            return;
        }

        setCsvFile(file);

        Papa.parse(file, {
            header: true,
            skipEmptyLines: true,
            transformHeader: (h) => h.trim().toLowerCase(),
            complete: (results) => {
                const fields = results.meta?.fields || [];
                const required = ["medicine_name", "stock_status", "quantity"];
                const missing = required.filter((col) => !fields.includes(col));

                if (missing.length > 0) {
                    setParseError(
                        `Missing required CSV column(s): ${missing.join(", ")}. Expected: medicine_name, stock_status, quantity`
                    );
                    return;
                }

                if (!results.data || results.data.length === 0) {
                    setParseError("The CSV file has no data rows.");
                    return;
                }

                setPreviewRows(results.data);
            },
            error: (err) => {
                setParseError(`Failed to parse CSV: ${err.message}`);
            }
        });
    };

    const handleClear = () => {
        setCsvFile(null);
        setPreviewRows([]);
        setParseError("");
        setServerError("");
        setUploadResult(null);
        if (fileInputRef.current) fileInputRef.current.value = "";
    };

    const handleConfirmUpload = async () => {
        if (!csvFile || previewRows.length === 0 || parseError) return;
        setUploading(true);
        setServerError("");
        setUploadResult(null);

        try {
            const data = await bulkUploadInventory(csvFile);
            setUploadResult(data);
        } catch (err) {
            setServerError(err.response?.data?.message || "Bulk upload failed.");
        } finally {
            setUploading(false);
        }
    };

    return (
        <div className="max-w-5xl mx-auto px-6 py-8 space-y-6">
            {/* Header */}
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-extrabold text-slate-900">{t("pharmacy.bulkTitle")}</h1>
                    <p className="text-sm text-slate-500 mt-1">
                        Upload a CSV with columns{" "}
                        <code className="px-1.5 py-0.5 rounded bg-slate-100 text-slate-800 text-xs">
                            medicine_name, stock_status, quantity
                        </code>{" "}
                        and preview rows before saving.
                    </p>
                </div>

                <div className="flex flex-wrap gap-2.5">
                    <button
                        type="button"
                        onClick={handleDownloadTemplate}
                        className="px-4 py-2 rounded-xl bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition"
                    >
                        ⬇ {t("pharmacy.downloadTemplate")}
                    </button>
                    <Link
                        to="/pharmacy/inventory"
                        className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold transition"
                    >
                        {t("pharmacy.backInventory")}
                    </Link>
                </div>
            </div>

            {/* File Picker Card */}
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <label className="block text-sm font-bold text-slate-900">
                            Select CSV File (.csv only)
                        </label>
                        <p className="text-xs text-slate-500 mt-0.5">
                            Allowed <code>stock_status</code> values: <code>in_stock</code>, <code>low_stock</code>, <code>out_of_stock</code>
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept=".csv"
                            onChange={handleFileChange}
                            className="text-sm text-slate-600 file:mr-3 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-sm file:font-semibold file:bg-emerald-50 file:text-emerald-700 hover:file:bg-emerald-100"
                        />
                        {csvFile && (
                            <button
                                type="button"
                                onClick={handleClear}
                                className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                            >
                                Clear
                            </button>
                        )}
                    </div>
                </div>

                {parseError && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                        {parseError}
                    </div>
                )}

                {serverError && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                        {serverError}
                    </div>
                )}
            </div>

            {/* Preview Table */}
            {previewRows.length > 0 && !parseError && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                            <h2 className="text-lg font-bold text-slate-900">
                                CSV Preview ({previewRows.length} rows)
                            </h2>
                            <p className="text-xs text-slate-500">
                                Review parsed rows below before confirming upload.
                            </p>
                        </div>

                        <button
                            type="button"
                            disabled={uploading}
                            onClick={handleConfirmUpload}
                            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm disabled:opacity-60 transition"
                        >
                            {uploading ? "Uploading..." : `Confirm & Upload (${previewRows.length} rows)`}
                        </button>
                    </div>

                    <div className="overflow-x-auto max-h-80 border border-slate-200 rounded-xl">
                        <table className="w-full text-left border-collapse text-sm">
                            <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500 sticky top-0">
                                <tr>
                                    <th className="py-2.5 px-4">#</th>
                                    <th className="py-2.5 px-4">medicine_name</th>
                                    <th className="py-2.5 px-4">stock_status</th>
                                    <th className="py-2.5 px-4">quantity</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {previewRows.map((row, idx) => (
                                    <tr key={idx} className="hover:bg-slate-50">
                                        <td className="py-2.5 px-4 text-xs text-slate-400">{idx + 1}</td>
                                        <td className="py-2.5 px-4 font-semibold text-slate-900">
                                            {row.medicine_name || "—"}
                                        </td>
                                        <td className="py-2.5 px-4 text-slate-700">
                                            {row.stock_status || "—"}
                                        </td>
                                        <td className="py-2.5 px-4 text-slate-800">
                                            {row.quantity ?? "—"}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {/* Upload Results Summary */}
            {uploadResult && (
                <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                    <h2 className="text-lg font-bold text-slate-900">Upload Results</h2>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200">
                            <p className="text-xs uppercase font-semibold text-slate-500">Total Rows</p>
                            <p className="text-2xl font-extrabold text-slate-900 mt-1">
                                {uploadResult.total_rows}
                            </p>
                        </div>
                        <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200">
                            <p className="text-xs uppercase font-semibold text-emerald-700">Updated</p>
                            <p className="text-2xl font-extrabold text-emerald-700 mt-1">
                                {uploadResult.success_count}
                            </p>
                        </div>
                        <div className="p-4 rounded-xl bg-red-50 border border-red-200">
                            <p className="text-xs uppercase font-semibold text-red-700">Failed</p>
                            <p className="text-2xl font-extrabold text-red-700 mt-1">
                                {uploadResult.failed_count}
                            </p>
                        </div>
                    </div>

                    {uploadResult.failed_rows?.length > 0 && (
                        <div className="space-y-2">
                            <h3 className="text-sm font-bold text-red-800">Failed Rows</h3>
                            <div className="border border-red-200 rounded-xl divide-y divide-red-100 bg-red-50/40">
                                {uploadResult.failed_rows.map((f, idx) => (
                                    <div key={idx} className="px-4 py-2.5 text-xs flex flex-wrap justify-between gap-2">
                                        <span className="font-semibold text-slate-800">
                                            Row {f.row}: {f.medicine_name || "(empty)"}
                                        </span>
                                        <span className="text-red-700 font-medium">{f.reason}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

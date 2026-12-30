import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { planPrescriptionPickup, symptomCheck } from "../services/medicineService";
import { getReorderAdvisor } from "../services/pharmacyService";

const SAMPLE_PROMPTS = [
    "I have high fever, shivering, and body ache",
    "Dry cough and sore throat since 2 days",
    "Mild acidity and stomach discomfort after meals"
];

export default function AIAssistantDrawer() {
    const { role } = useAuth();
    const isPharmacist = role === "pharmacist";
    const fileInputRef = useRef(null);

    const [open, setOpen] = useState(false);
    const [mode, setMode] = useState(isPharmacist ? "advisor" : "symptoms");
    const [input, setInput] = useState("");
    const [thinking, setThinking] = useState(false);
    const [messages, setMessages] = useState([]);

    useEffect(() => {
        const handleOpen = () => setOpen(true);
        window.addEventListener("open-care-assistant", handleOpen);
        return () => window.removeEventListener("open-care-assistant", handleOpen);
    }, []);

    const pushUserMessage = (text) => {
        setMessages((prev) => [...prev, { id: Date.now() + Math.random(), sender: "user", text }]);
    };

    const pushAssistantMessage = (payload) => {
        setMessages((prev) => [...prev, { id: Date.now() + Math.random(), sender: "assistant", ...payload }]);
    };

    const handleSendSymptoms = async (promptText) => {
        const text = (promptText ?? input).trim();
        if (!text || thinking) return;

        setInput("");
        pushUserMessage(text);
        setThinking(true);

        try {
            const data = await symptomCheck(text);
            pushAssistantMessage({
                kind: "symptoms",
                data
            });
        } catch (err) {
            pushAssistantMessage({
                kind: "error",
                text: err.response?.data?.message || "Could not analyze symptoms right now. Please try again."
            });
        } finally {
            setThinking(false);
        }
    };

    const handlePrescriptionSelected = async (e) => {
        const file = e.target.files?.[0];
        if (!file || thinking) return;
        e.target.value = "";

        pushUserMessage(`Uploaded prescription: ${file.name}`);
        setThinking(true);

        try {
            const coords = await new Promise((resolve) => {
                if (!navigator.geolocation) return resolve({ lat: 23.02, lng: 72.57 });
                navigator.geolocation.getCurrentPosition(
                    (pos) => resolve({ lat: pos.coords.latitude, lng: pos.coords.longitude }),
                    () => resolve({ lat: 23.02, lng: 72.57 }),
                    { timeout: 1500 }
                );
            });
            const data = await planPrescriptionPickup(file, coords.lat, coords.lng, 15);
            pushAssistantMessage({
                kind: "plan",
                data
            });
        } catch (err) {
            pushAssistantMessage({
                kind: "error",
                text: err.response?.data?.message || "Could not read that prescription image. Try a clearer photo."
            });
        } finally {
            setThinking(false);
        }
    };

    const handleRunAdvisor = async () => {
        if (thinking) return;
        pushUserMessage("Analyze my store's low stock, expiring batches, and local demand.");
        setThinking(true);

        try {
            const data = await getReorderAdvisor();
            pushAssistantMessage({
                kind: "advisor",
                data
            });
        } catch (err) {
            pushAssistantMessage({
                kind: "error",
                text: err.response?.data?.message || "Could not load store reorder summary."
            });
        } finally {
            setThinking(false);
        }
    };

    const handleDownloadReorderCsv = (advisorResult) => {
        if (!advisorResult) return;
        const rows = [["Category", "Medicine", "Strength", "Current Stock", "Notes"]];
        for (const item of advisorResult.urgent_restock || []) {
            rows.push(["Urgent Restock", item.name, item.strength || "", item.quantity_in_stock, `Threshold: ${item.low_stock_threshold}`]);
        }
        for (const item of advisorResult.new_demand_opportunities || []) {
            rows.push(["New Opportunity", item.name, item.strength || "", 0, `${item.search_count} searches (${item.unmet_demand_count} unmet)`]);
        }
        for (const item of advisorResult.expiring_soon || []) {
            rows.push(["Expiring Soon", item.name, "", item.quantity_in_stock, `Expires: ${new Date(item.expiry_date).toLocaleDateString()}`]);
        }
        const csvContent = rows.map((r) => r.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n");
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = "medifind_reorder_plan.csv";
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <>
            {/* Right-Side ChatGPT / Claude-Style Panel */}
            {open && (
                <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/40 backdrop-blur-[2px]">
                    <div className="w-full sm:max-w-lg h-[100dvh] max-h-[100dvh] min-w-0 bg-white sm:rounded-l-2xl shadow-2xl flex flex-col overflow-hidden">
                        {/* Minimal Top Bar */}
                        <div className="px-4 sm:px-5 py-3.5 sm:py-4 border-b border-slate-100 flex items-center justify-between gap-2 bg-white shrink-0">
                            <div className="flex items-center gap-2.5 min-w-0">
                                <div className="w-8 h-8 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-sm shrink-0">
                                    +
                                </div>
                                <div className="min-w-0">
                                    <h2 className="font-bold text-sm text-[#111111] truncate">MediFind Care Assistant</h2>
                                    <p className="text-[11px] text-slate-500 truncate">
                                        {isPharmacist ? "Store inventory & patient guidance" : "Symptom guidance & pickup planner"}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                                {messages.length > 0 && (
                                    <button
                                        type="button"
                                        onClick={() => setMessages([])}
                                        className="px-2.5 py-1 rounded-lg text-xs font-medium text-slate-500 hover:bg-slate-100"
                                    >
                                        New chat
                                    </button>
                                )}
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    className="w-8 h-8 rounded-full hover:bg-slate-100 text-slate-500 flex items-center justify-center font-bold"
                                    aria-label="Close assistant"
                                >
                                    ✕
                                </button>
                            </div>
                        </div>

                        {/* Conversational Thread */}
                        <div className="flex-1 min-h-0 overflow-y-auto px-4 sm:px-5 py-5 space-y-5 bg-[#f8fbfc]">
                            {messages.length === 0 ? (
                                <div className="min-h-full flex flex-col items-center justify-center text-center px-1 sm:px-3 space-y-5">
                                    <div className="w-12 h-12 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
                                        <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
                                        </svg>
                                    </div>
                                    <div className="space-y-1">
                                        <h3 className="text-lg font-bold text-[#111111]">
                                            How can I help you today?
                                        </h3>
                                        <p className="text-xs text-slate-500 max-w-xs mx-auto">
                                            Describe your symptoms, upload a prescription for the fewest pharmacy stops, or check store reorder insights.
                                        </p>
                                    </div>

                                    <div className="w-full space-y-2 text-left">
                                        {isPharmacist && (
                                            <button
                                                type="button"
                                                onClick={handleRunAdvisor}
                                                className="w-full p-3.5 rounded-2xl bg-white border border-emerald-200 hover:border-emerald-600 text-xs font-semibold text-[#111111] shadow-sm transition flex items-center justify-between"
                                            >
                                                <span>Run Store Reorder &amp; Demand Summary</span>
                                                <span className="text-emerald-600">→</span>
                                            </button>
                                        )}

                                        {SAMPLE_PROMPTS.map((sample) => (
                                            <button
                                                key={sample}
                                                type="button"
                                                onClick={() => handleSendSymptoms(sample)}
                                                className="w-full p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-emerald-600 text-xs text-slate-700 text-left shadow-sm transition flex items-center justify-between gap-2"
                                            >
                                                <span className="min-w-0">&ldquo;{sample}&rdquo;</span>
                                                <span className="text-slate-400 shrink-0">→</span>
                                            </button>
                                        ))}
                                    </div>
                                </div>
                            ) : (
                                messages.map((msg) =>
                                    msg.sender === "user" ? (
                                        <div key={msg.id} className="flex justify-end">
                                            <div className="max-w-[82%] px-4 py-2.5 rounded-2xl rounded-br-sm bg-emerald-700 text-white text-sm shadow-sm">
                                                {msg.text}
                                            </div>
                                        </div>
                                    ) : (
                                        <div key={msg.id} className="flex items-start gap-2.5">
                                            <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold shrink-0 mt-0.5">
                                                +
                                            </div>
                                            <div className="flex-1 bg-white border border-slate-200 rounded-2xl rounded-tl-sm p-4 shadow-sm space-y-3 text-sm">
                                                {msg.kind === "error" && (
                                                    <p className="text-xs text-red-600">{msg.text}</p>
                                                )}

                                                {msg.kind === "symptoms" && (
                                                    <div className="space-y-3">
                                                        {msg.data.ai_analysis?.advice && (
                                                            <p className="text-xs text-slate-700 leading-relaxed">
                                                                {msg.data.ai_analysis.advice}
                                                            </p>
                                                        )}

                                                        {msg.data.ai_analysis?.see_doctor_if && (
                                                            <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                                                                <strong>See a doctor if:</strong> {msg.data.ai_analysis.see_doctor_if}
                                                            </div>
                                                        )}

                                                        {msg.data.recommended_medicines?.length > 0 && (
                                                            <div className="space-y-1.5">
                                                                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                                                    Suggested Medicines
                                                                </p>
                                                                {msg.data.recommended_medicines.map((rec) => (
                                                                    <div
                                                                        key={rec._id}
                                                                        className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-2"
                                                                    >
                                                                        <div>
                                                                            <p className="font-semibold text-xs text-slate-900">
                                                                                {rec.medicine_id?.name}
                                                                            </p>
                                                                            <p className="text-[11px] text-slate-500">
                                                                                For {rec.disease_id?.name}
                                                                            </p>
                                                                        </div>
                                                                        {rec.medicine_id?._id && (
                                                                            <Link
                                                                                to={`/medicines/${rec.medicine_id._id}/availability`}
                                                                                onClick={() => setOpen(false)}
                                                                                className="px-2.5 py-1 rounded-lg bg-emerald-600 text-white text-[11px] font-semibold"
                                                                            >
                                                                                Find Stock
                                                                            </Link>
                                                                        )}
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        )}

                                                        <p className="text-[11px] text-slate-400">
                                                            {msg.data.ai_analysis?.disclaimer}
                                                        </p>
                                                    </div>
                                                )}

                                                {msg.kind === "plan" && (
                                                    <div className="space-y-3">
                                                        {msg.data.interactions?.length > 0 && (
                                                            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800">
                                                                <strong>{msg.data.interactions_found} interaction(s) noted:</strong>{" "}
                                                                {msg.data.interactions.map((i) => i.pair?.join(" + ")).join(", ")}
                                                            </div>
                                                        )}
                                                        <p className="text-xs font-bold text-slate-800">
                                                            Pickup Plan ({msg.data.stops_needed || 0} stop{msg.data.stops_needed === 1 ? "" : "s"})
                                                        </p>
                                                        {(msg.data.pickup_plan || []).map((stop, idx) => (
                                                            <div key={stop.pharmacy_id} className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200 space-y-1">
                                                                <div className="flex justify-between text-xs font-bold text-slate-900">
                                                                    <span>Stop {idx + 1}: {stop.pharmacy_name}</span>
                                                                    {stop.distance_km != null && <span className="text-emerald-700">{stop.distance_km} km</span>}
                                                                </div>
                                                                <p className="text-[11px] text-slate-600">{stop.address}</p>
                                                                <div className="flex flex-wrap gap-1 pt-1">
                                                                    {stop.medicines_to_pick_up?.map((m) => (
                                                                        <span key={m.medicine_id} className="px-2 py-0.5 rounded-full bg-white border border-emerald-200 text-[11px] font-medium">
                                                                            {m.name} (₹{m.price})
                                                                        </span>
                                                                    ))}
                                                                </div>
                                                            </div>
                                                        ))}
                                                    </div>
                                                )}

                                                {msg.kind === "advisor" && (
                                                    <div className="space-y-3">
                                                        {msg.data.ai_summary && (
                                                            <p className="text-xs text-slate-700 whitespace-pre-line leading-relaxed">
                                                                {typeof msg.data.ai_summary === "string"
                                                                    ? msg.data.ai_summary
                                                                    : JSON.stringify(msg.data.ai_summary, null, 2)}
                                                            </p>
                                                        )}
                                                        <div className="grid grid-cols-3 gap-2 text-center text-xs">
                                                            <div className="p-2 rounded-xl bg-amber-50 border border-amber-200">
                                                                <div className="font-bold text-amber-700">{msg.data.urgent_restock?.length || 0}</div>
                                                                <div className="text-[10px] text-amber-800">Urgent</div>
                                                            </div>
                                                            <div className="p-2 rounded-xl bg-sky-50 border border-sky-200">
                                                                <div className="font-bold text-sky-700">{msg.data.new_demand_opportunities?.length || 0}</div>
                                                                <div className="text-[10px] text-sky-800">Demand</div>
                                                            </div>
                                                            <div className="p-2 rounded-xl bg-red-50 border border-red-200">
                                                                <div className="font-bold text-red-700">{msg.data.expiring_soon?.length || 0}</div>
                                                                <div className="text-[10px] text-red-800">Expiring</div>
                                                            </div>
                                                        </div>
                                                        <button
                                                            type="button"
                                                            onClick={() => handleDownloadReorderCsv(msg.data)}
                                                            className="w-full py-2 rounded-xl border border-slate-300 hover:bg-slate-50 text-xs font-semibold text-slate-800"
                                                        >
                                                            Download Supplier Order CSV
                                                        </button>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )
                                )
                            )}

                            {thinking && (
                                <div className="flex items-center gap-2.5">
                                    <div className="w-7 h-7 rounded-full bg-emerald-600 text-white flex items-center justify-center text-xs font-bold">
                                        +
                                    </div>
                                    <div className="px-4 py-2.5 rounded-2xl bg-white border border-slate-200 text-xs text-slate-500 flex items-center gap-1.5">
                                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce" />
                                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.15s]" />
                                        <span className="w-1.5 h-1.5 rounded-full bg-slate-400 animate-bounce [animation-delay:0.3s]" />
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* ChatGPT / Claude-Style Bottom Composer */}
                        <div className="p-4 border-t border-slate-100 bg-white space-y-2.5">
                            <input
                                ref={fileInputRef}
                                type="file"
                                accept="image/*"
                                onChange={handlePrescriptionSelected}
                                className="hidden"
                            />

                            <div className="flex flex-wrap items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setMode("symptoms")}
                                    className={`px-3 py-1 rounded-full text-[11px] font-semibold transition ${
                                        mode === "symptoms"
                                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                            : "text-slate-500 hover:bg-slate-100"
                                    }`}
                                >
                                    Symptoms
                                </button>
                                <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="px-3 py-1 rounded-full text-[11px] font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200 transition"
                                >
                                    + Upload Prescription
                                </button>
                                {isPharmacist && (
                                    <button
                                        type="button"
                                        onClick={handleRunAdvisor}
                                        className="px-3 py-1 rounded-full text-[11px] font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 hover:bg-emerald-100 transition"
                                    >
                                        Reorder Summary
                                    </button>
                                )}
                            </div>

                            <form
                                onSubmit={(e) => {
                                    e.preventDefault();
                                    handleSendSymptoms();
                                }}
                                className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-2xl px-3.5 py-2 focus-within:border-emerald-600 focus-within:bg-white transition"
                            >
                                <input
                                    type="text"
                                    value={input}
                                    onChange={(e) => setInput(e.target.value)}
                                    placeholder="Ask about symptoms or medicines..."
                                    className="flex-1 min-w-0 bg-transparent text-sm text-[#111111] placeholder-slate-400 focus:outline-none py-1"
                                />
                                <button
                                    type="submit"
                                    disabled={thinking || !input.trim()}
                                    aria-label="Send message"
                                    className="w-8 h-8 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 text-white flex items-center justify-center transition shrink-0"
                                >
                                    <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
                                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 12h14M12 5l7 7-7 7" />
                                    </svg>
                                </button>
                            </form>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
}

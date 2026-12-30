import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import L from "leaflet";
import { Circle, MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { getMedicineAvailability } from "../services/medicineService";

const ZOOM_BY_RADIUS = { 1: 15, 5: 13, 10: 12, 20: 11 };

const STOCK_BADGE_STYLES = {
    in_stock: "bg-emerald-100 text-emerald-800 border-emerald-200",
    low_stock: "bg-orange-100 text-orange-800 border-orange-200",
    out_of_stock: "bg-red-100 text-red-800 border-red-200",
};

// Helper to smoothly fly/re-center the Leaflet map when target center or zoom changes
function RecenterMap({ center, zoom }) {
    const map = useMap();
    useEffect(() => {
        map.flyTo(center, zoom, { duration: 0.7 });
    }, [center, zoom, map]);
    return null;
}

const getMarkerColors = (stockStatus) => {
    if (stockStatus === "in_stock") return { bg: "#16a34a", border: "#15803d" };
    if (stockStatus === "low_stock") return { bg: "#ea580c", border: "#c2410c" };
    return { bg: "#dc2626", border: "#b91c1c" };
};

const createUserLocationIcon = () =>
    L.divIcon({
        className: "",
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        popupAnchor: [0, -14],
        html: `
            <div style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center;">
                <span class="animate-ping" style="position:absolute;width:24px;height:24px;border-radius:9999px;background:rgba(59,130,246,0.45);"></span>
                <span style="position:relative;width:14px;height:14px;border-radius:9999px;background:#2563eb;border:2.5px solid #ffffff;box-shadow:0 2px 6px rgba(0,0,0,0.35);"></span>
            </div>
        `,
    });

const createPharmacyIcon = (stockStatus, price, isSelected) => {
    const { bg, border } = getMarkerColors(stockStatus);
    const label = price != null ? `✚ ₹${price}` : "✚";
    const scale = isSelected ? "scale(1.15)" : "scale(1)";
    const shadow = isSelected
        ? "0 0 0 4px rgba(16,185,129,0.35), 0 8px 16px rgba(0,0,0,0.28)"
        : "0 4px 10px rgba(0,0,0,0.22)";

    return L.divIcon({
        className: "",
        iconSize: [68, 36],
        iconAnchor: [34, 36],
        popupAnchor: [0, -34],
        html: `
            <div style="display:flex;flex-direction:column;align-items:center;transform:${scale};transform-origin:bottom center;transition:transform 0.15s ease;">
                <div style="background:${bg};color:#ffffff;border:2px solid #ffffff;outline:1.5px solid ${border};border-radius:9999px;padding:3px 9px;font-size:11px;font-weight:700;line-height:1.2;white-space:nowrap;box-shadow:${shadow};letter-spacing:0.01em;">
                    ${label}
                </div>
                <div style="width:0;height:0;border-left:6px solid transparent;border-right:6px solid transparent;border-top:7px solid ${bg};margin-top:-1px;filter:drop-shadow(0 2px 2px rgba(0,0,0,0.2));"></div>
            </div>
        `,
    });
};

const computeStockStatus = (qty, threshold = 30, isAvailable = true) => {
    if (!isAvailable || qty <= 0) return "out_of_stock";
    if (qty <= threshold) return "low_stock";
    return "in_stock";
};

export default function AvailabilityMap() {
    const { t } = useTranslation();
    const { id } = useParams();

    // Default to Ahmedabad center if geolocation is denied/unavailable
    const [coords, setCoords] = useState({ lat: 23.02, lng: 72.57 });
    const [locationStatus, setLocationStatus] = useState("Detecting your location...");
    const [radius, setRadius] = useState(5);
    const [medicine, setMedicine] = useState(null);
    const [pharmacies, setPharmacies] = useState([]);
    const [loading, setLoading] = useState(true);
    const [liveBanner, setLiveBanner] = useState("");
    const [selectedPharmacy, setSelectedPharmacy] = useState(null);

    // 1. Get browser GPS location
    useEffect(() => {
        if (!navigator.geolocation) {
            setLocationStatus("Geolocation not supported — using Ahmedabad default (23.02, 72.57)");
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setCoords({
                    lat: Number(pos.coords.latitude.toFixed(4)),
                    lng: Number(pos.coords.longitude.toFixed(4))
                });
                setLocationStatus("Centered on your current location");
            },
            () => {
                setLocationStatus("Location permission denied — using Ahmedabad default (23.02, 72.57)");
            }
        );
    }, []);

    // 2. Fetch nearby availability whenever id, coords, or radius changes
    useEffect(() => {
        const fetchAvailability = async () => {
            setLoading(true);
            setSelectedPharmacy(null);
            try {
                const data = await getMedicineAvailability(id, coords.lat, coords.lng, radius);
                setMedicine(data.medicine);
                setPharmacies(data.pharmacies || []);
            } catch (err) {
                console.error("Availability fetch error:", err);
            } finally {
                setLoading(false);
            }
        };
        fetchAvailability();
    }, [id, coords, radius]);

    // 3. Subscribe to MongoDB real-time updates via SSE
    useEffect(() => {
        const apiBase = import.meta.env.VITE_API_URL || "http://localhost:5000/api";
        const eventSource = new EventSource(`${apiBase}/medicines/${id}/stream`);

        eventSource.onmessage = (event) => {
            const update = JSON.parse(event.data);
            const newStatus = computeStockStatus(
                update.quantity_in_stock,
                update.low_stock_threshold,
                update.is_available
            );

            setPharmacies((prev) =>
                prev.map((p) =>
                    p.pharmacy_id === update.pharmacy_id
                        ? { ...p, quantity_in_stock: update.quantity_in_stock, stock_status: newStatus }
                        : p
                )
            );
            setLiveBanner("Live stock update received just now!");
            setTimeout(() => setLiveBanner(""), 4000);
        };

        return () => eventSource.close();
    }, [id]);

    return (
        <div className="max-w-6xl mx-auto px-6 py-8 space-y-5">
            {/* Header & Radius Filter */}
            <div className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
                <div>
                    <h1 className="text-2xl font-bold text-slate-900">
                        {medicine ? `${t("map.title")}: ${medicine.name}` : t("map.title")}
                    </h1>
                    <p className="text-xs text-slate-500 mt-1">{locationStatus}</p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold text-slate-600 mr-1">{t("map.radius")}</span>
                    {[1, 5, 10, 20].map((r) => (
                        <button
                            key={r}
                            onClick={() => setRadius(r)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition ${
                                radius === r
                                    ? "bg-emerald-600 text-white border-emerald-600"
                                    : "bg-white text-slate-700 border-slate-300 hover:bg-slate-50"
                            }`}
                        >
                            {r} km
                        </button>
                    ))}
                    <button
                        onClick={() => {
                            setCoords({ lat: 23.02, lng: 72.57 });
                            setLocationStatus("Demo mode: Ahmedabad (23.02, 72.57)");
                        }}
                        className="ml-2 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-100 text-slate-700 hover:bg-slate-200"
                    >
                        {t("map.demoBtn")}
                    </button>
                </div>
            </div>

            {liveBanner && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm font-semibold">
                    📡 {liveBanner}
                </div>
            )}

            {/* Legend */}
            <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-600">
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-green-500 inline-block" /> In Stock</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-orange-500 inline-block" /> Low Stock</span>
                <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-red-500 inline-block" /> Out of Stock</span>
                <span className="ml-auto font-semibold text-slate-700">
                    {loading ? "Loading..." : `${pharmacies.length} pharmacies within ${radius} km`}
                </span>
            </div>

            {/* Split-Screen Pharmacy List + Leaflet Map */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                {/* Left Panel: Scrollable Pharmacy Cards */}
                <div className="lg:col-span-1 max-h-[300px] lg:h-[500px] lg:max-h-none overflow-y-auto pr-1 space-y-3">
                    {loading ? (
                        <div className="bg-white border border-slate-200 rounded-2xl p-5 text-sm text-slate-500">
                            Searching nearby pharmacies...
                        </div>
                    ) : pharmacies.length === 0 ? (
                        <div className="bg-white border border-slate-200 rounded-2xl p-5 text-sm text-slate-500 space-y-2">
                            <p className="font-semibold text-slate-700">No pharmacies found within {radius} km.</p>
                            <p className="text-xs">Try increasing the search radius or switching to the Ahmedabad Demo location.</p>
                        </div>
                    ) : (
                        pharmacies.map((p) => {
                            const isSelected = selectedPharmacy?.pharmacy_id === p.pharmacy_id;
                            const badgeStyle = STOCK_BADGE_STYLES[p.stock_status] || STOCK_BADGE_STYLES.out_of_stock;
                            return (
                                <button
                                    key={p.pharmacy_id}
                                    type="button"
                                    onClick={() => setSelectedPharmacy(p)}
                                    className={`w-full text-left bg-white rounded-2xl p-4 border transition shadow-sm ${
                                        isSelected
                                            ? "border-emerald-500 ring-2 ring-emerald-200"
                                            : "border-slate-200 hover:border-emerald-300"
                                    }`}
                                >
                                    <div className="flex items-start justify-between gap-2">
                                        <h2 className="font-bold text-sm text-slate-900 leading-snug">{p.name}</h2>
                                        <span className={`shrink-0 px-2 py-0.5 rounded-full text-[11px] font-semibold border uppercase ${badgeStyle}`}>
                                            {p.stock_status.replace("_", " ")}
                                        </span>
                                    </div>
                                    <div className="mt-2 flex items-center justify-between text-xs text-slate-600">
                                        <span>📍 <strong>{p.distance} km</strong> away</span>
                                        {p.price != null && (
                                            <span className="font-bold text-slate-900">₹{p.price}</span>
                                        )}
                                    </div>
                                    <div className="mt-1.5 text-xs text-slate-500 flex items-center justify-between">
                                        <span>Stock: {p.quantity_in_stock} units</span>
                                        <span>{p.hours_type} ({p.opening_time} - {p.closing_time})</span>
                                    </div>
                                    {p.address && (
                                        <p className="mt-1.5 text-[11px] text-slate-400 truncate">{p.address}</p>
                                    )}
                                </button>
                            );
                        })
                    )}
                </div>

                {/* Right Panel: Leaflet Map */}
                <div className="lg:col-span-2 h-[380px] lg:h-[500px] w-full rounded-2xl overflow-hidden border border-slate-200 shadow-sm">
                    <MapContainer
                        center={[coords.lat, coords.lng]}
                        zoom={ZOOM_BY_RADIUS[radius] || 13}
                        dragging={true}
                        touchZoom={true}
                        scrollWheelZoom={false}
                        className="h-full w-full"
                    >
                        <RecenterMap
                            center={
                                selectedPharmacy?.latitude && selectedPharmacy?.longitude
                                    ? [selectedPharmacy.latitude, selectedPharmacy.longitude]
                                    : [coords.lat, coords.lng]
                            }
                            zoom={selectedPharmacy ? 16 : ZOOM_BY_RADIUS[radius] || 13}
                        />
                        <TileLayer
                            attribution="Tiles &copy; Esri &mdash; Source: Esri, HERE, Garmin, USGS, Intermap, INCREMENT P, NRCan, Esri Japan, METI, Esri China (Hong Kong), Esri Korea, Esri (Thailand), NGCC, &copy; OpenStreetMap contributors"
                            url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}"
                        />

                        {/* Visual Search Radius Ring */}
                        <Circle
                            center={[coords.lat, coords.lng]}
                            radius={radius * 1000}
                            pathOptions={{
                                color: "#10b981",
                                fillColor: "#10b981",
                                fillOpacity: 0.08,
                                weight: 1.5,
                                dashArray: "6 6",
                            }}
                        />

                        {/* User Location Marker */}
                        <Marker
                            position={[coords.lat, coords.lng]}
                            icon={createUserLocationIcon()}
                            zIndexOffset={500}
                        >
                            <Popup><strong>You are here</strong></Popup>
                        </Marker>

                        {/* Pharmacy Markers */}
                        {pharmacies.map((p) => {
                            if (!p.latitude || !p.longitude) return null;
                            const isSelected = selectedPharmacy?.pharmacy_id === p.pharmacy_id;
                            const phoneNumber = p.phone?.[0];
                            return (
                                <Marker
                                    key={p.pharmacy_id}
                                    position={[p.latitude, p.longitude]}
                                    icon={createPharmacyIcon(p.stock_status, p.price, isSelected)}
                                    zIndexOffset={isSelected ? 1000 : 100}
                                    eventHandlers={{
                                        click: () => setSelectedPharmacy(p),
                                    }}
                                >
                                    <Popup>
                                        <div className="text-xs space-y-1.5 min-w-[190px]">
                                            <div className="font-bold text-sm text-slate-900">{p.name}</div>
                                            <div>Distance: <strong>{p.distance} km</strong>{p.price != null ? ` • ₹${p.price}` : ""}</div>
                                            <div>Status: <strong className="uppercase">{p.stock_status.replace("_", " ")}</strong> ({p.quantity_in_stock} left)</div>
                                            <div>Hours: {p.hours_type} ({p.opening_time} - {p.closing_time})</div>
                                            <div className="pt-1.5 flex items-center gap-2">
                                                {phoneNumber && (
                                                    <a
                                                        href={`tel:${phoneNumber}`}
                                                        className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold no-underline"
                                                    >
                                                        📞 Call
                                                    </a>
                                                )}
                                                <a
                                                    href={`https://www.google.com/maps/dir/?api=1&destination=${p.latitude},${p.longitude}`}
                                                    target="_blank"
                                                    rel="noreferrer"
                                                    className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-semibold no-underline"
                                                >
                                                    🧭 Directions
                                                </a>
                                            </div>
                                        </div>
                                    </Popup>
                                </Marker>
                            );
                        })}
                    </MapContainer>
                </div>
            </div>
        </div>
    );
}
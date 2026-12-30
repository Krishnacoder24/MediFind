import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import L from "leaflet";
import { MapContainer, Marker, TileLayer, useMap, useMapEvents } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import { registerPharmacy } from "../services/authService";

const pinIcon = L.divIcon({
    className: "",
    iconSize: [28, 36],
    iconAnchor: [14, 36],
    html: `
        <div style="display:flex;flex-direction:column;align-items:center;">
            <div style="width:22px;height:22px;border-radius:9999px;background:#059669;border:3px solid #ffffff;box-shadow:0 3px 8px rgba(0,0,0,0.3);"></div>
            <div style="width:0;height:0;border-left:5px solid transparent;border-right:5px solid transparent;border-top:8px solid #059669;margin-top:-2px;"></div>
        </div>
    `
});

function LocationPinPicker({ position, onSelect }) {
    const map = useMap();
    useMapEvents({
        click(e) {
            const lat = Number(e.latlng.lat.toFixed(6));
            const lng = Number(e.latlng.lng.toFixed(6));
            onSelect(lat, lng);
            map.panTo([lat, lng]);
        }
    });

    return <Marker position={[position.lat, position.lng]} icon={pinIcon} />;
}

export default function PharmacyRegister() {
    const { t } = useTranslation();
    const [step, setStep] = useState(1);
    const [submitted, setSubmitted] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    const [form, setForm] = useState({
        owner_name: "",
        email: "",
        password: "",
        confirmPassword: "",
        pharmacy_name: "",
        license_no: "",
        phone_number: "",
        address: "",
        city: "",
        pincode: "",
        latitude: 23.0225,
        longitude: 72.5714
    });

    const handleChange = (e) => {
        const { name, value } = e.target;
        setForm((prev) => ({ ...prev, [name]: value }));
        setError("");
    };

    const validateStep1 = () => {
        if (!form.owner_name.trim()) return "Owner / pharmacist name is required.";
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) return "Valid email address is required.";
        if (form.password.length < 8) return "Password must be at least 8 characters.";
        if (form.password !== form.confirmPassword) return "Passwords do not match.";
        return "";
    };

    const validateStep2 = () => {
        if (!form.pharmacy_name.trim()) return "Pharmacy name is required.";
        if (!form.license_no.trim()) return "Drug license number is required.";
        if (!/^\d{10}$/.test(form.phone_number.trim())) return "Phone number must be 10 digits.";
        if (!form.address.trim()) return "Street address is required.";
        return "";
    };

    const validateStep3 = () => {
        if (!form.city.trim()) return "City is required.";
        if (!/^\d{6}$/.test(form.pincode.trim())) return "Pincode must be 6 digits.";
        return "";
    };

    const handleNext = () => {
        const errMsg = step === 1 ? validateStep1() : validateStep2();
        if (errMsg) {
            setError(errMsg);
            return;
        }
        setError("");
        setStep((s) => s + 1);
    };

    const handleDetectLocation = () => {
        if (!navigator.geolocation) {
            setError("Geolocation is not supported by your browser.");
            return;
        }
        navigator.geolocation.getCurrentPosition(
            (pos) => {
                setForm((prev) => ({
                    ...prev,
                    latitude: Number(pos.coords.latitude.toFixed(6)),
                    longitude: Number(pos.coords.longitude.toFixed(6))
                }));
            },
            () => setError("Could not detect GPS location. Click on the map to drop your pin.")
        );
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        const errMsg = validateStep3();
        if (errMsg) {
            setError(errMsg);
            return;
        }

        setLoading(true);
        setError("");
        try {
            await registerPharmacy({
                name: form.owner_name.trim(),
                owner_name: form.owner_name.trim(),
                email: form.email.trim(),
                password: form.password,
                pharmacy_name: form.pharmacy_name.trim(),
                license_no: form.license_no.trim(),
                phone_number: form.phone_number.trim(),
                address: form.address.trim(),
                city: form.city.trim(),
                pincode: form.pincode.trim(),
                latitude: form.latitude,
                longitude: form.longitude
            });
            setSubmitted(true);
        } catch (err) {
            setError(err.response?.data?.message || "Pharmacy registration failed.");
        } finally {
            setLoading(false);
        }
    };

    if (submitted) {
        return (
            <div className="max-w-lg mx-auto px-6 py-14">
                <div className="bg-white border border-amber-200 rounded-2xl p-8 text-center shadow-sm space-y-4">
                    <div className="w-14 h-14 mx-auto rounded-full bg-amber-100 text-amber-700 flex items-center justify-center">
                        <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    </div>
                    <span className="inline-block px-3 py-1 text-xs font-bold uppercase tracking-wide rounded-full bg-amber-100 text-amber-800">
                        Pending Verification
                    </span>
                    <h1 className="text-2xl font-extrabold text-slate-900">
                        Pharmacy Registered!
                    </h1>
                    <p className="text-sm text-slate-600 leading-relaxed">
                        <strong>{form.pharmacy_name}</strong> has been submitted for review. An administrator will verify your license (<strong>{form.license_no}</strong>) before you can sign in.
                    </p>
                    <div className="pt-2 flex flex-wrap justify-center gap-3">
                        <Link
                            to="/pharmacy/login"
                            className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold transition"
                        >
                            Go to Pharmacy Login
                        </Link>
                        <Link
                            to="/"
                            className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold transition"
                        >
                            Back Home
                        </Link>
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="max-w-2xl mx-auto px-6 py-10">
            <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm space-y-6">
                {/* Header */}
                <div className="text-center space-y-1">
                    <span className="inline-block px-3 py-1 text-xs font-semibold uppercase tracking-wide rounded-full bg-emerald-100 text-emerald-700">
                        Pharmacy Partner Onboarding
                    </span>
                    <h1 className="text-2xl font-extrabold text-slate-900">
                        {t("pharmacy.registerTitle")}
                    </h1>
                    <p className="text-sm text-slate-500">
                        Step {step} of 3 — {step === 1 ? "Account Credentials" : step === 2 ? "Pharmacy Details" : "Location & Map Pin"}
                    </p>
                </div>

                {/* Step Progress Bar */}
                <div className="grid grid-cols-3 gap-2">
                    {[1, 2, 3].map((num) => (
                        <div
                            key={num}
                            className={`h-2 rounded-full transition ${
                                step >= num ? "bg-emerald-600" : "bg-slate-200"
                            }`}
                        />
                    ))}
                </div>

                {error && (
                    <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-4">
                    {step === 1 && (
                        <>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Owner / Pharmacist Full Name *
                                </label>
                                <input
                                    type="text"
                                    name="owner_name"
                                    value={form.owner_name}
                                    onChange={handleChange}
                                    placeholder="e.g. Rajesh Shah"
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Email Address *
                                </label>
                                <input
                                    type="email"
                                    name="email"
                                    value={form.email}
                                    onChange={handleChange}
                                    placeholder="pharmacy@example.com"
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Password (min 8 chars) *
                                    </label>
                                    <input
                                        type="password"
                                        name="password"
                                        value={form.password}
                                        onChange={handleChange}
                                        placeholder="••••••••"
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Confirm Password *
                                    </label>
                                    <input
                                        type="password"
                                        name="confirmPassword"
                                        value={form.confirmPassword}
                                        onChange={handleChange}
                                        placeholder="••••••••"
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                            </div>
                        </>
                    )}

                    {step === 2 && (
                        <>
                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Pharmacy Name *
                                </label>
                                <input
                                    type="text"
                                    name="pharmacy_name"
                                    value={form.pharmacy_name}
                                    onChange={handleChange}
                                    placeholder="e.g. HealthPlus Medical Store"
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Drug License Number *
                                    </label>
                                    <input
                                        type="text"
                                        name="license_no"
                                        value={form.license_no}
                                        onChange={handleChange}
                                        placeholder="e.g. GJ-AMD-2025-1042"
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Phone Number (10 digits) *
                                    </label>
                                    <input
                                        type="tel"
                                        name="phone_number"
                                        maxLength={10}
                                        value={form.phone_number}
                                        onChange={handleChange}
                                        placeholder="9876543210"
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-semibold text-slate-700 mb-1">
                                    Full Street Address *
                                </label>
                                <textarea
                                    name="address"
                                    rows={2}
                                    value={form.address}
                                    onChange={handleChange}
                                    placeholder="Shop 4, Ground Floor, CG Road..."
                                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                />
                            </div>
                        </>
                    )}

                    {step === 3 && (
                        <>
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        City *
                                    </label>
                                    <input
                                        type="text"
                                        name="city"
                                        value={form.city}
                                        onChange={handleChange}
                                        placeholder="Ahmedabad"
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                                        Pincode (6 digits) *
                                    </label>
                                    <input
                                        type="text"
                                        name="pincode"
                                        maxLength={6}
                                        value={form.pincode}
                                        onChange={handleChange}
                                        placeholder="380009"
                                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
                                    />
                                </div>
                            </div>

                            {/* Map Pin Picker */}
                            <div className="space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <label className="text-xs font-semibold text-slate-700">
                                        Click on the map to pin your pharmacy location *
                                    </label>
                                    <button
                                        type="button"
                                        onClick={handleDetectLocation}
                                        className="px-3 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-xs font-semibold text-slate-700"
                                    >
                                        Use My GPS
                                    </button>
                                </div>

                                <div className="h-60 rounded-xl overflow-hidden border border-slate-300">
                                    <MapContainer
                                        center={[form.latitude, form.longitude]}
                                        zoom={13}
                                        className="h-full w-full"
                                    >
                                        <TileLayer
                                            attribution="&copy; OpenStreetMap contributors"
                                            url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
                                        />
                                        <LocationPinPicker
                                            position={{ lat: form.latitude, lng: form.longitude }}
                                            onSelect={(lat, lng) =>
                                                setForm((prev) => ({ ...prev, latitude: lat, longitude: lng }))
                                            }
                                        />
                                    </MapContainer>
                                </div>

                                <p className="text-xs text-slate-500">
                                    Selected coordinates: <strong>{form.latitude}</strong>, <strong>{form.longitude}</strong>
                                </p>
                            </div>
                        </>
                    )}

                    {/* Navigation Buttons */}
                    <div className="flex items-center justify-between pt-2">
                        {step > 1 ? (
                            <button
                                type="button"
                                onClick={() => {
                                    setError("");
                                    setStep((s) => s - 1);
                                }}
                                className="px-5 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-sm font-semibold transition"
                            >
                                ← Back
                            </button>
                        ) : (
                            <div />
                        )}

                        {step < 3 ? (
                            <button
                                type="button"
                                onClick={handleNext}
                                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm transition"
                            >
                                Next →
                            </button>
                        ) : (
                            <button
                                type="submit"
                                disabled={loading}
                                className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm disabled:opacity-60 transition"
                            >
                                {loading ? "Submitting..." : "Submit Registration"}
                            </button>
                        )}
                    </div>
                </form>

                <p className="text-center text-xs text-slate-500">
                    Already verified?{" "}
                    <Link to="/pharmacy/login" className="font-semibold text-emerald-600 hover:underline">
                        Pharmacy Login
                    </Link>
                </p>
            </div>
        </div>
    );
}

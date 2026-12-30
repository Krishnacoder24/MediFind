import api from "./api";

export const searchMedicines = async (q, params = {}) => {
    const res = await api.get("/medicines/search", { params: { q, ...params } });
    return res.data;
};

export const getMedicineInfo = async (id) => {
    const res = await api.get(`/medicines/${id}/info`);
    return res.data;
};

export const checkDrugInteractions = async (drugs) => {
    const query = Array.isArray(drugs) ? drugs.join(",") : drugs;
    const res = await api.get("/medicines/interactions", { params: { drugs: query } });
    return res.data;
};

export const getMedicineAvailability = async (id, lat, lng, radius = 5) => {
    const res = await api.get(`/medicines/${id}/availability`, {
        params: { lat, lng, radius }
    });
    return res.data;
};

export const identifyMedicinePhoto = async (file) => {
    const formData = new FormData();
    formData.append("image", file);
    const res = await api.post("/medicines/identify", formData, {
        headers: { "Content-Type": "multipart/form-data" }
    });
    return res.data;
};

export const scanPrescription = async (file) => {
    const formData = new FormData();
    formData.append("image", file);
    const res = await api.post("/prescriptions/scan", formData, {
        headers: { "Content-Type": "multipart/form-data" }
    });
    return res.data;
};

export const planPrescriptionPickup = async (file, lat, lng, radius = 15) => {
    const formData = new FormData();
    formData.append("image", file);
    const params = lat !== undefined && lng !== undefined ? { lat, lng, radius } : {};
    const res = await api.post("/prescriptions/plan", formData, {
        params,
        headers: { "Content-Type": "multipart/form-data" }
    });
    return res.data;
};

export const searchDiseases = async (q = "") => {
    const res = await api.get("/diseases", { params: q ? { q } : {} });
    return res.data;
};

export const getDiseaseMedicines = async (id) => {
    const res = await api.get(`/diseases/${id}/medicines`);
    return res.data;
};

export const symptomCheck = async (symptoms) => {
    const res = await api.post("/diseases/symptom-check", { symptoms });
    return res.data;
};

export const explainMedicineSimply = async (id, lang = "en") => {
    const res = await api.get(`/medicines/${id}/explain`, {
        params: lang ? { lang } : {}
    });
    return res.data;
};
import api from "./api";

export const getInventory = async () => {
    const res = await api.get("/pharmacy/inventory");
    return res.data;
};

export const addInventoryItem = async (data) => {
    const res = await api.post("/pharmacy/inventory", data);
    return res.data;
};

export const updateInventoryItem = async (medicineId, data) => {
    const res = await api.put(`/pharmacy/inventory/${medicineId}`, data);
    return res.data;
};

export const deleteInventoryItem = async (medicineId) => {
    const res = await api.delete(`/pharmacy/inventory/${medicineId}`);
    return res.data;
};

export const bulkUploadInventory = async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await api.post("/pharmacy/inventory/bulk", formData, {
        headers: { "Content-Type": "multipart/form-data" }
    });
    return res.data;
};

export const getShortageHeatmap = async (pharmacyId, range = "") => {
    const params = {};
    if (pharmacyId) params.pharmacy_id = pharmacyId;
    if (range) params.range = range;
    const res = await api.get("/pharmacy/heatmap", { params });
    return res.data;
};

export const getReorderAdvisor = async () => {
    const res = await api.get("/pharmacy/advisor");
    return res.data;
};

export const getPharmacyAnalytics = async () => {
    const res = await api.get("/pharmacy/analytics");
    return res.data;
};

export const getPharmacyAlertsSummary = async () => {
    const res = await api.get("/pharmacy/alerts-summary");
    return res.data;
};

export const getPharmacyIntimations = async () => {
    const res = await api.get("/intimations/pharmacy");
    return res.data;
};

export const updateIntimationStatus = async (id, data) => {
    const res = await api.put(`/intimations/${id}/status`, data);
    return res.data;
};


import api from "./api";

export const getAlerts = async (unreadOnly = false) => {
    const res = await api.get("/alerts", {
        params: unreadOnly ? { unread: "true" } : {}
    });
    return res.data;
};

export const markAlertAsRead = async (id) => {
    const res = await api.put(`/alerts/${id}/read`);
    return res.data;
};

export const createRestockAlert = async (medicineId, pharmacyId = null) => {
    const payload = { medicine_id: medicineId };
    if (pharmacyId) payload.pharmacy_id = pharmacyId;
    const res = await api.post("/alerts/restock", payload);
    return res.data;
};

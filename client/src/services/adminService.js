import api from "./api";

export const getAdminOverview = async () => {
    const res = await api.get("/admin/overview");
    return res.data;
};

export const getPendingPharmacies = async () => {
    const res = await api.get("/admin/pharmacies/pending");
    return res.data;
};

export const verifyPharmacy = async (pharmacyUserId, isVerified = true) => {
    const res = await api.put(`/admin/pharmacies/${pharmacyUserId}/verify`, {
        is_verified: isVerified
    });
    return res.data;
};

export const getPendingMedicines = async () => {
    const res = await api.get("/admin/medicines/pending");
    return res.data;
};

export const approvePendingMedicine = async (id, action = "approve") => {
    const res = await api.put(`/admin/medicines/${id}/approve`, { action });
    return res.data;
};

export const getPendingInteractions = async () => {
    const res = await api.get("/admin/interactions/pending");
    return res.data;
};

export const verifyInteraction = async (id, severity) => {
    const res = await api.put(`/admin/interactions/${id}/verify`, severity ? { severity } : {});
    return res.data;
};

export const getAllUsers = async (role = "") => {
    const res = await api.get("/admin/users", { params: role ? { role } : {} });
    return res.data;
};

export const deleteUser = async (id) => {
    const res = await api.delete(`/admin/users/${id}`);
    return res.data;
};

export const getAllPharmacies = async () => {
    const res = await api.get("/admin/pharmacies");
    return res.data;
};

export const deletePharmacy = async (id) => {
    const res = await api.delete(`/admin/pharmacies/${id}`);
    return res.data;
};

export const addMedicine = async (data) => {
    const res = await api.post("/admin/medicines", data);
    return res.data;
};

export const deleteMedicine = async (id) => {
    const res = await api.delete(`/admin/medicines/${id}`);
    return res.data;
};

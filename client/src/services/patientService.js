import api from "./api";

export const getPatientMedicines = async (type) => {
    const res = await api.get("/patient/medicines", {
        params: type ? { type } : {}
    });
    return res.data;
};

export const addPatientMedicine = async (data) => {
    const res = await api.post("/patient/medicines", data);
    return res.data;
};

export const updatePatientMedicine = async (id, data) => {
    const res = await api.put(`/patient/medicines/${id}`, data);
    return res.data;
};

export const deletePatientMedicine = async (id) => {
    const res = await api.delete(`/patient/medicines/${id}`);
    return res.data;
};

export const getMedicalHistory = async () => {
    const res = await api.get("/patient/history");
    return res.data;
};

export const addMedicalHistory = async (data) => {
    const res = await api.post("/patient/history", data);
    return res.data;
};

export const deleteMedicalHistory = async (id) => {
    const res = await api.delete(`/patient/history/${id}`);
    return res.data;
};

export const getRecommendedMedicines = async () => {
    const res = await api.get("/patient/history/medicines");
    return res.data;
};

export const createIntimation = async (data) => {
    const res = await api.post("/intimations", data);
    return res.data;
};

export const getPatientIntimations = async () => {
    const res = await api.get("/intimations/patient");
    return res.data;
};

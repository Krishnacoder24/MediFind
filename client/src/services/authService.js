import api from "./api";

export const registerPatient = async (data) => {
    const res = await api.post("/auth/patient/register", data);
    if (res.data?.token) {
        localStorage.setItem("token", res.data.token);
        localStorage.setItem("role", res.data.user?.role || "patient");
    }
    return res.data;
};

export const loginPatient = async (credentials) => {
    const res = await api.post("/auth/patient/login", credentials);
    if (res.data?.token) {
        localStorage.setItem("token", res.data.token);
        localStorage.setItem("role", res.data.user?.role || "patient");
    }
    return res.data;
};

export const registerPharmacy = async (data) => {
    const res = await api.post("/auth/pharmacy/register", data);
    return res.data;
};

export const loginPharmacy = async (credentials) => {
    const res = await api.post("/auth/pharmacy/login", credentials);
    if (res.data?.token) {
        localStorage.setItem("token", res.data.token);
        localStorage.setItem("role", res.data.user?.role || "pharmacist");
    }
    return res.data;
};

export const loginAdmin = async (credentials) => {
    const res = await api.post("/auth/admin/login", credentials);
    if (res.data?.token) {
        localStorage.setItem("token", res.data.token);
        localStorage.setItem("role", res.data.user?.role || "admin");
    }
    return res.data;
};

export const getMe = async () => {
    const res = await api.get("/auth/me");
    return res.data;
};

export const logout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("role");
};


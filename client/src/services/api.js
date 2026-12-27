import axios from "axios";

const api = axios.create({
    baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api"
});

// Request interceptor: attach JWT token to every outgoing request
api.interceptors.request.use(
    (config) => {
        const token = localStorage.getItem("token");
        if (token) {
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
    },
    (error) => Promise.reject(error)
);

// Response interceptor: handle 401 Unauthorized globally
api.interceptors.response.use(
    (response) => response,
    (error) => {
        const status = error.response?.status;
        const requestUrl = error.config?.url || "";
        const isLoginRequest = requestUrl.includes("/login");

        if (status === 401 && !isLoginRequest) {
            const previousRole = localStorage.getItem("role");
            localStorage.removeItem("token");
            localStorage.removeItem("role");
            window.location.href = previousRole === "pharmacist" ? "/pharmacy/login" : "/patient/login";
        }

        return Promise.reject(error);
    }
);

export default api;
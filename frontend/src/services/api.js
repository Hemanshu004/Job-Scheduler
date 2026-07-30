import axios, { AxiosInstance, AxiosError } from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

// Create axios instance
const api = axios.create({
    baseURL: API_URL,
    headers: {
        'Content-Type': 'application/json',
    },
});

// Request interceptor to add auth token
api.interceptors.request.use((config) => {
    const token = localStorage.getItem('token');
    if (token) {
        config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
});

// Response interceptor for error handling
api.interceptors.response.use(
    (response) => response,
    (error) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    },
);

// Auth API
export const authApi = {
    signup: async (email, password) => {
        const response = await api.post('/auth/signup', { email, password });
        return response.data;
    },
    login: async (email, password) => {
        const response = await api.post('/auth/login', { email, password });
        return response.data;
    },
    me: async () => {
        const response = await api.get('/auth/me');
        return response.data;
    },
};

// Jobs API

export const jobsApi = {
    list: async (params) => {
        const response = await api.get('/jobs', { params });
        return response.data;
    },
    get: async (id) => {
        const response = await api.get(`/jobs/${id}`);
        return response.data;
    },
    create: async (data) => {
        const response = await api.post('/jobs', data);
        return response.data;
    },
    retry: async (id) => {
        const response = await api.post(`/jobs/${id}/retry`);
        return response.data;
    },
    cancel: async (id) => {
        const response = await api.post(`/jobs/${id}/cancel`);
        return response.data;
    },
    stats: async () => {
        const response = await api.get('/jobs/stats');
        return response.data;
    },
    timeline: async (days) => {
        const response = await api.get('/jobs/timeline', { params: { days } });
        return response.data;
    },
};

export default api;

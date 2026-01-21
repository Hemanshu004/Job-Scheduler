import axios, { AxiosInstance, AxiosError } from 'axios';

const API_URL = import.meta.env.VITE_API_URL || '/api';

// Create axios instance
const api: AxiosInstance = axios.create({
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
    (error: AxiosError) => {
        if (error.response?.status === 401) {
            localStorage.removeItem('token');
            window.location.href = '/login';
        }
        return Promise.reject(error);
    }
);

// Auth API
export const authApi = {
    signup: async (email: string, password: string) => {
        const response = await api.post('/auth/signup', { email, password });
        return response.data;
    },
    login: async (email: string, password: string) => {
        const response = await api.post('/auth/login', { email, password });
        return response.data;
    },
    me: async () => {
        const response = await api.get('/auth/me');
        return response.data;
    },
};

// Jobs API
export interface Job {
    id: string;
    user_id: string;
    type: 'email' | 'webhook' | 'report';
    payload: Record<string, unknown>;
    status: string;
    priority: number;
    attempts: number;
    max_attempts: number;
    scheduled_at: string | null;
    started_at: string | null;
    completed_at: string | null;
    failed_at: string | null;
    failure_reason: string | null;
    result: Record<string, unknown> | null;
    created_at: string;
    updated_at: string;
}

export interface JobStateHistory {
    id: string;
    job_id: string;
    from_status: string | null;
    to_status: string;
    reason: string | null;
    created_at: string;
}

export interface CreateJobRequest {
    type: 'email' | 'webhook' | 'report';
    payload: Record<string, unknown>;
    scheduled_at?: string;
    max_attempts?: number;
}

export const jobsApi = {
    list: async (params?: { status?: string; type?: string; limit?: number; offset?: number }) => {
        const response = await api.get('/jobs', { params });
        return response.data as { jobs: Job[]; total: number };
    },
    get: async (id: string) => {
        const response = await api.get(`/jobs/${id}`);
        return response.data as { job: Job; history: JobStateHistory[] };
    },
    create: async (data: CreateJobRequest) => {
        const response = await api.post('/jobs', data);
        return response.data as Job;
    },
    retry: async (id: string) => {
        const response = await api.post(`/jobs/${id}/retry`);
        return response.data as Job;
    },
    cancel: async (id: string) => {
        const response = await api.post(`/jobs/${id}/cancel`);
        return response.data as Job;
    },
    stats: async () => {
        const response = await api.get('/jobs/stats');
        return response.data as Record<string, number>;
    },
    timeline: async (days?: number) => {
        const response = await api.get('/jobs/timeline', { params: { days } });
        return response.data as Array<{ date: string; status: string; count: number }>;
    },
};

export default api;

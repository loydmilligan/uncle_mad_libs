/**
 * API Client
 * Axios-based HTTP client for Uncle Mad Libs API
 */
import axios, { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from 'axios';
import { useAuthStore } from '../store/authStore';

// API base URL from environment or dynamically determined
const getApiBaseUrl = (): string => {
  // First check environment variable
  if (import.meta.env.VITE_API_URL) {
    return import.meta.env.VITE_API_URL;
  }

  // For Cloudflare tunnel or production, use the API subdomain
  if (window.location.hostname === 'uncle.mattmariani.com') {
    return 'https://uncle-api.mattmariani.com';
  }

  // For local network access, use the same host but backend port
  if (window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') {
    return `http://${window.location.hostname}:8000`;
  }

  // Default to localhost
  return 'http://localhost:8000';
};

const API_BASE_URL = getApiBaseUrl();

/**
 * Create axios instance with default configuration
 */
export const apiClient: AxiosInstance = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
  timeout: 30000, // 30 second timeout
  headers: {
    'Content-Type': 'application/json',
  },
});

/**
 * Request interceptor to add auth token
 */
apiClient.interceptors.request.use(
  (config: InternalAxiosRequestConfig) => {
    const token = useAuthStore.getState().token;
    if (token && config.headers) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

/**
 * Response interceptor for error handling
 */
apiClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<ApiErrorResponse>) => {
    // Handle 401 Unauthorized - clear auth and redirect to login
    if (error.response?.status === 401) {
      const logout = useAuthStore.getState().logout;
      logout();
      // Redirect to login page
      window.location.href = '/login';
    }

    // Extract error message from API response
    const errorMessage =
      error.response?.data?.message || error.message || 'An unexpected error occurred';

    // Create enhanced error object
    const enhancedError = {
      ...error,
      message: errorMessage,
      statusCode: error.response?.status,
      code: error.response?.data?.code,
      details: error.response?.data?.details,
    };

    return Promise.reject(enhancedError);
  }
);

/**
 * Type definitions for API responses
 */
export interface ApiErrorResponse {
  code: string;
  message: string;
  details?: Array<{
    field: string;
    message: string;
    type: string;
  }>;
}

export interface PaginationMeta {
  page: number;
  per_page: number;
  total_pages: number;
  total_items: number;
}

export interface ListResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

export interface SuccessResponse<T = any> {
  message: string;
  data?: T;
}

/**
 * Generic API request helpers
 */
export const api = {
  /**
   * GET request
   */
  get: async <T>(url: string, params?: Record<string, any>): Promise<T> => {
    const response = await apiClient.get<T>(url, { params });
    return response.data;
  },

  /**
   * POST request
   */
  post: async <T, D = any>(url: string, data?: D): Promise<T> => {
    const response = await apiClient.post<T>(url, data);
    return response.data;
  },

  /**
   * PUT request
   */
  put: async <T, D = any>(url: string, data?: D): Promise<T> => {
    const response = await apiClient.put<T>(url, data);
    return response.data;
  },

  /**
   * PATCH request
   */
  patch: async <T, D = any>(url: string, data?: D): Promise<T> => {
    const response = await apiClient.patch<T>(url, data);
    return response.data;
  },

  /**
   * DELETE request
   */
  delete: async <T>(url: string): Promise<T> => {
    const response = await apiClient.delete<T>(url);
    return response.data;
  },

  /**
   * Upload file
   */
  upload: async <T>(url: string, file: File, onProgress?: (progress: number) => void): Promise<T> => {
    const formData = new FormData();
    formData.append('file', file);

    const response = await apiClient.post<T>(url, formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (onProgress && progressEvent.total) {
          const percentCompleted = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onProgress(percentCompleted);
        }
      },
    });

    return response.data;
  },
};

export default api;

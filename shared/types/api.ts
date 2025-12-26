/**
 * API Response Type Definitions
 * Shared types for API requests and responses
 */

import { UserRole } from './enums';

/**
 * Standard error response
 */
export interface ErrorResponse {
  code: string;
  message: string;
  details?: ValidationError[];
}

/**
 * Validation error detail
 */
export interface ValidationError {
  field: string;
  message: string;
  type: string;
}

/**
 * Standard success response
 */
export interface SuccessResponse<T = any> {
  message: string;
  data?: T;
}

/**
 * Pagination metadata
 */
export interface PaginationMeta {
  page: number;
  perPage: number;
  totalPages: number;
  totalItems: number;
}

/**
 * Paginated list response
 */
export interface ListResponse<T> {
  items: T[];
  meta: PaginationMeta;
}

/**
 * Pagination parameters
 */
export interface PaginationParams {
  page?: number;
  perPage?: number;
}

/**
 * Sort parameters
 */
export interface SortParams {
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

/**
 * Filter parameters
 */
export interface FilterParams {
  [key: string]: any;
}

/**
 * List request parameters
 */
export interface ListRequestParams extends PaginationParams, SortParams {
  filters?: FilterParams;
}

/**
 * Authentication token response
 */
export interface TokenResponse {
  accessToken: string;
  tokenType: string;
  userId: string;
  role: UserRole;
}

/**
 * Token refresh request
 */
export interface TokenRefreshRequest {
  token: string;
}

/**
 * File upload response
 */
export interface FileUploadResponse {
  s3Key: string;
  url: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
}

/**
 * Batch operation response
 */
export interface BatchOperationResponse {
  successful: number;
  failed: number;
  errors?: Array<{
    id: string;
    error: string;
  }>;
}

/**
 * Health check response
 */
export interface HealthCheckResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  service: string;
  timestamp: string;
  checks?: {
    database?: boolean;
    redis?: boolean;
    s3?: boolean;
  };
}

/**
 * WebSocket message types
 */
export interface WebSocketMessage<T = any> {
  type: string;
  payload: T;
  timestamp: string;
}

/**
 * API error class
 */
export class ApiError extends Error {
  constructor(
    public statusCode: number,
    public code: string,
    message: string,
    public details?: ValidationError[]
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

/**
 * API request options
 */
export interface ApiRequestOptions {
  headers?: Record<string, string>;
  timeout?: number;
  signal?: AbortSignal;
}

/**
 * Async job response
 */
export interface AsyncJobResponse {
  jobId: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  message?: string;
  result?: any;
  error?: string;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}

/**
 * Bulk upload response
 */
export interface BulkUploadResponse {
  totalFiles: number;
  successfulUploads: number;
  failedUploads: number;
  uploadedFiles: FileUploadResponse[];
  errors?: Array<{
    fileName: string;
    error: string;
  }>;
}

/**
 * Search response
 */
export interface SearchResponse<T> {
  results: T[];
  totalResults: number;
  query: string;
  facets?: Record<string, Array<{ value: string; count: number }>>;
}

/**
 * Metrics response
 */
export interface MetricsResponse {
  metric: string;
  value: number;
  unit?: string;
  timestamp: string;
  breakdown?: Record<string, number>;
}

/**
 * Export response
 */
export interface ExportResponse {
  exportId: string;
  format: 'csv' | 'json' | 'xlsx' | 'pdf';
  status: 'preparing' | 'ready' | 'failed';
  downloadUrl?: string;
  expiresAt?: string;
}

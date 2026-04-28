export interface ApiResponse<T = any> {
  code: number;
  message: string;
  data?: T;
  timestamp: number;
}

export interface Pagination {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponse<T = any> {
  code: number;
  message: string;
  data: {
    list: T[];
    pagination: Pagination;
  };
  timestamp: number;
}

export interface ErrorResponse {
  code: number;
  message: string;
  error?: string;
  details?: any;
  timestamp: number;
}

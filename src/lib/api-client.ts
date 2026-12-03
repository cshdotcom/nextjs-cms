/**
 * Unified API Client with authentication, error handling, token refresh, and retry logic.
 * All API calls should go through this client to ensure consistent auth headers.
 */

interface ApiClientOptions {
  method?: string;
  body?: unknown;
  headers?: Record<string, string>;
  retries?: number;
  retryDelay?: number;
  skipAuthRefresh?: boolean;
}

interface ApiResponse<T = unknown> {
  data: T | null;
  error: string | null;
  status: number;
  ok: boolean;
  code?: string;
}

// Error code to message mapping (Chinese)
const ERROR_MESSAGES: Record<string, string> = {
  UNAUTHORIZED: '未授权，请先登录',
  FORBIDDEN: '权限不足',
  NOT_FOUND: '资源不存在',
  VALIDATION_ERROR: '数据验证失败',
  RATE_LIMITED: '请求过于频繁，请稍后重试',
  SERVER_ERROR: '服务器内部错误',
  NETWORK_ERROR: '网络连接失败',
  TIMEOUT: '请求超时',
};

class ApiClient {
  private baseUrl: string;
  private defaultRetries: number;
  private defaultRetryDelay: number;
  private onUnauthorized: (() => Promise<void>) | null = null;
  private isRefreshing = false;
  private refreshPromise: Promise<boolean> | null = null;

  constructor(baseUrl = '') {
    this.baseUrl = baseUrl;
    this.defaultRetries = 1;
    this.defaultRetryDelay = 1000;
  }

  /**
   * Set callback for when a 401 response is received
   */
  setOnUnauthorized(callback: () => Promise<void>) {
    this.onUnauthorized = callback;
  }

  /**
   * Attempt to refresh the auth token
   */
  private async tryRefreshToken(): Promise<boolean> {
    if (this.isRefreshing && this.refreshPromise) {
      return this.refreshPromise;
    }

    this.isRefreshing = true;
    this.refreshPromise = (async () => {
      try {
        // Trigger NextAuth session refresh via the session endpoint
        const res = await fetch('/api/auth/session', {
          method: 'GET',
          credentials: 'include',
        });
        return res.ok;
      } catch {
        return false;
      } finally {
        this.isRefreshing = false;
        this.refreshPromise = null;
      }
    })();

    return this.refreshPromise;
  }

  /**
   * Make an authenticated API request
   */
  async request<T = unknown>(path: string, options: ApiClientOptions = {}): Promise<ApiResponse<T>> {
    const {
      method = 'GET',
      body,
      headers = {},
      retries = this.defaultRetries,
      retryDelay = this.defaultRetryDelay,
      skipAuthRefresh = false,
    } = options;

    const url = `${this.baseUrl}${path}`;
    const requestHeaders: Record<string, string> = {
      'Content-Type': 'application/json',
      ...headers,
    };

    let lastError: string | null = null;
    let lastStatus = 0;
    let lastCode: string | undefined;

    for (let attempt = 0; attempt <= retries; attempt++) {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

        const fetchOptions: RequestInit = {
          method,
          headers: requestHeaders,
          credentials: 'include',
          signal: controller.signal,
        };

        if (body && method !== 'GET') {
          fetchOptions.body = JSON.stringify(body);
        }

        const response = await fetch(url, fetchOptions);
        clearTimeout(timeoutId);
        lastStatus = response.status;

        // Handle 401 Unauthorized with token refresh
        if (response.status === 401 && !skipAuthRefresh) {
          // Try to refresh token
          const refreshed = await this.tryRefreshToken();
          if (refreshed && attempt < retries) {
            // Retry the request after refresh
            continue;
          }

          // Refresh failed, notify auth handler
          if (this.onUnauthorized) {
            await this.onUnauthorized();
          }

          return {
            data: null,
            error: ERROR_MESSAGES.UNAUTHORIZED,
            status: 401,
            ok: false,
            code: 'UNAUTHORIZED',
          };
        }

        // Handle 403 Forbidden
        if (response.status === 403) {
          return {
            data: null,
            error: ERROR_MESSAGES.FORBIDDEN,
            status: 403,
            ok: false,
            code: 'FORBIDDEN',
          };
        }

        // Handle 404 Not Found
        if (response.status === 404) {
          return {
            data: null,
            error: ERROR_MESSAGES.NOT_FOUND,
            status: 404,
            ok: false,
            code: 'NOT_FOUND',
          };
        }

        // Handle 429 Rate Limited
        if (response.status === 429) {
          if (attempt < retries) {
            await this.delay(retryDelay * (attempt + 1) * 2);
            continue;
          }
          return {
            data: null,
            error: ERROR_MESSAGES.RATE_LIMITED,
            status: 429,
            ok: false,
            code: 'RATE_LIMITED',
          };
        }

        // Parse response
        let data: T | null = null;
        const contentType = response.headers.get('content-type');
        if (contentType?.includes('application/json')) {
          try {
            data = await response.json();
          } catch {
            // Empty JSON response
          }
        }

        if (response.ok) {
          return { data, error: null, status: response.status, ok: true };
        }

        // Extract error message from response
        const errorData = data as { error?: string; code?: string } | null;
        const errorMsg = errorData?.error || ERROR_MESSAGES.SERVER_ERROR;
        lastCode = errorData?.code;
        lastError = errorMsg;

        // Don't retry client errors (4xx) except 429 and 401
        if (response.status >= 400 && response.status < 500 && response.status !== 429) {
          return { data: null, error: errorMsg, status: response.status, ok: false, code: lastCode };
        }

        // Retry on server errors or 429
        if (attempt < retries) {
          await this.delay(retryDelay * (attempt + 1));
          continue;
        }

        return { data: null, error: errorMsg, status: response.status, ok: false, code: lastCode };
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          lastError = ERROR_MESSAGES.TIMEOUT;
          lastStatus = 408;
        } else {
          lastError = err instanceof Error ? err.message : ERROR_MESSAGES.NETWORK_ERROR;
          lastStatus = 0;
        }

        if (attempt < retries) {
          await this.delay(retryDelay * (attempt + 1));
          continue;
        }
      }
    }

    return {
      data: null,
      error: lastError || ERROR_MESSAGES.NETWORK_ERROR,
      status: lastStatus,
      ok: false,
      code: lastCode,
    };
  }

  /**
   * GET request
   */
  async get<T = unknown>(path: string, options?: Omit<ApiClientOptions, 'method' | 'body'>): Promise<ApiResponse<T>> {
    return this.request<T>(path, { ...options, method: 'GET' });
  }

  /**
   * POST request
   */
  async post<T = unknown>(path: string, body?: unknown, options?: Omit<ApiClientOptions, 'method' | 'body'>): Promise<ApiResponse<T>> {
    return this.request<T>(path, { ...options, method: 'POST', body });
  }

  /**
   * PUT request
   */
  async put<T = unknown>(path: string, body?: unknown, options?: Omit<ApiClientOptions, 'method' | 'body'>): Promise<ApiResponse<T>> {
    return this.request<T>(path, { ...options, method: 'PUT', body });
  }

  /**
   * PATCH request
   */
  async patch<T = unknown>(path: string, body?: unknown, options?: Omit<ApiClientOptions, 'method' | 'body'>): Promise<ApiResponse<T>> {
    return this.request<T>(path, { ...options, method: 'PATCH', body });
  }

  /**
   * DELETE request
   */
  async delete<T = unknown>(path: string, options?: Omit<ApiClientOptions, 'method' | 'body'>): Promise<ApiResponse<T>> {
    return this.request<T>(path, { ...options, method: 'DELETE' });
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

// Singleton instance
export const apiClient = new ApiClient();

// Convenience hook-friendly functions
export async function apiGet<T = unknown>(path: string) {
  return apiClient.get<T>(path);
}

export async function apiPost<T = unknown>(path: string, body?: unknown) {
  return apiClient.post<T>(path, body);
}

export async function apiPut<T = unknown>(path: string, body?: unknown) {
  return apiClient.put<T>(path, body);
}

export async function apiPatch<T = unknown>(path: string, body?: unknown) {
  return apiClient.patch<T>(path, body);
}

export async function apiDelete<T = unknown>(path: string) {
  return apiClient.delete<T>(path);
}

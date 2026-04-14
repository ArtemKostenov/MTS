export class ApiError extends Error {
  status: number;

  constructor(message: string, status = 500) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export interface HttpClientOptions {
  baseUrl: string;
  defaultHeaders?: HeadersInit;
}

export class HttpClient {
  private readonly baseUrl: string;
  private readonly defaultHeaders: HeadersInit;

  constructor(options: HttpClientOptions) {
    this.baseUrl = options.baseUrl;
    this.defaultHeaders = options.defaultHeaders ?? {};
  }

  async get<T>(path: string, signal?: AbortSignal, headers?: HeadersInit) {
    return this.request<T>(path, {
      method: "GET",
      signal,
      headers,
    });
  }

  async post<T>(path: string, body: unknown, signal?: AbortSignal, headers?: HeadersInit) {
    return this.request<T>(path, {
      method: "POST",
      body,
      signal,
      headers,
    });
  }

  async patch<T>(path: string, body: unknown, signal?: AbortSignal, headers?: HeadersInit) {
    return this.request<T>(path, {
      method: "PATCH",
      body,
      signal,
      headers,
    });
  }

  async delete<T>(path: string, signal?: AbortSignal, headers?: HeadersInit) {
    return this.request<T>(path, {
      method: "DELETE",
      signal,
      headers,
    });
  }

  private async request<T>(
    path: string,
    options: {
      method: string;
      signal?: AbortSignal;
      body?: unknown;
      headers?: HeadersInit;
    },
  ) {
    const response = await fetch(this.buildUrl(path), {
      method: options.method,
      headers: {
        ...this.defaultHeaders,
        ...(options.body ? { "Content-Type": "application/json" } : {}),
        ...options.headers,
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });

    return this.parseResponse<T>(response);
  }

  private buildUrl(path: string) {
    if (path.startsWith("http://") || path.startsWith("https://")) {
      return path;
    }

    return `${this.baseUrl}${path}`;
  }

  private async parseResponse<T>(response: Response) {
    if (!response.ok) {
      let message = "Не удалось выполнить запрос к API.";

      try {
        const payload = (await response.json()) as { message?: string };
        if (payload?.message) {
          message = payload.message;
        }
      } catch {
        message = response.statusText || message;
      }

      throw new ApiError(message, response.status);
    }

    const contentType = response.headers.get("content-type") ?? "";

    if (response.status === 204) {
      return undefined as T;
    }

    if (contentType.includes("application/json")) {
      return (await response.json()) as T;
    }

    return (await response.text()) as T;
  }
}

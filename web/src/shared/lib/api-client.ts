/** What is already running, sent along with `execution_in_progress`. */
export type ActiveExecution = { flow_type: string; subject_id: string };

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly activeExecution?: ActiveExecution,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

export class NetworkError extends Error {
  constructor() {
    super("Não foi possível conectar. Tente de novo.");
    this.name = "NetworkError";
  }
}

type ApiErrorBody = { detail?: { code?: string; message?: string } | unknown };

const GENERIC_ERROR_MESSAGE = "Algo deu errado. Tente de novo.";
const SERVER_UNAVAILABLE_MESSAGE = "O servidor não respondeu. Tente de novo em instantes.";

async function toApiError(response: Response): Promise<ApiError> {
  const body = (await response.json().catch(() => ({}))) as ApiErrorBody;
  const detail = body.detail;
  if (detail && typeof detail === "object" && "code" in detail) {
    const { code, message, active_execution } = detail as {
      code: string;
      message?: string;
      active_execution?: ActiveExecution;
    };
    return new ApiError(response.status, code, message ?? GENERIC_ERROR_MESSAGE, active_execution);
  }
  // The Next.js proxy answers a bare 500 when the API is down, same as an API crash.
  if (response.status >= 500) {
    return new ApiError(response.status, "server_unavailable", SERVER_UNAVAILABLE_MESSAGE);
  }
  const code = response.status === 422 ? "validation_error" : "unexpected_error";
  return new ApiError(response.status, code, GENERIC_ERROR_MESSAGE);
}

type ApiRequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
};

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const { body } = options;
  // The browser sets the content type of a form itself, with the boundary between its parts.
  const isJson = body !== undefined && !(body instanceof FormData);
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method: options.method ?? "GET",
      headers: isJson ? { "Content-Type": "application/json" } : undefined,
      body: isJson ? JSON.stringify(body) : (body as FormData | undefined),
      credentials: "same-origin",
    });
  } catch {
    throw new NetworkError();
  }

  if (!response.ok) {
    throw await toApiError(response);
  }
  if (response.status === 204) {
    return undefined as T;
  }
  return (await response.json()) as T;
}

/** The app is already on its way to the sign-in page, so this is not an error to show. */
export function isSessionExpired(error: unknown): boolean {
  return isApiError(error, "not_authenticated");
}

export function isApiError(error: unknown, code?: string): error is ApiError {
  return error instanceof ApiError && (code === undefined || error.code === code);
}

/** 422 is an address whose id is not even valid. */
export function isMissing(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 404 || error.status === 422);
}

export type ApiErrorCode =
    | "disabled"
    | "origin"
    | "auth"
    | "csrf"
    | "invalid"
    | "taken"
    | "full"
    | "throttled"
    | "funds"
    | "claimed"
    | "notEmpty"
    | "unavailable"
    | "network"
    | "switched";

export interface ApiFailure {
    ok: false;
    code: ApiErrorCode;
}

export type ApiResult = { ok: true; data: Record<string, unknown> } | ApiFailure;

export type ApiFields = Record<string, string | number>;

export type Fetcher = (url: string, init: RequestInit) => Promise<Response>;

export interface Api {
    get: (file: string) => Promise<ApiResult>;
    post: (file: string, fields: ApiFields, keepalive?: boolean) => Promise<ApiResult>;
}

// Origin of the PHP application that keeps the accounts, empty switches every account feature off
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

// Longest wait for an answer before the server counts as unreachable, in milliseconds
export const API_TIMEOUT_MS = 8000;

// Codes the server can answer with, "switched" is only raised by the client
const SERVER_CODES: readonly ApiErrorCode[] = [
    "disabled",
    "origin",
    "auth",
    "csrf",
    "invalid",
    "taken",
    "full",
    "throttled",
    "funds",
    "claimed",
    "notEmpty",
    "unavailable",
];

/**
 * Builds the failure of a code, the page writes its sentence in the language on screen.
 *
 * @param code - Error code
 * @returns The failed result
 */
export function failure(code: ApiErrorCode): ApiFailure {
    return { ok: false, code };
}

/**
 * Turns an HTTP answer into a result, whatever its body.
 *
 * A refusal made before PHP, such as a proxy limit or a missing file, is not JSON: its status
 * then decides the code.
 *
 * @param status - HTTP status
 * @param body - Parsed JSON body, null when it was not JSON
 * @returns The data of a successful answer, or the failure
 */
export function readAnswer(status: number, body: unknown): ApiResult {
    const data =
        typeof body === "object" && body !== null ? (body as Record<string, unknown>) : null;

    if (status >= 200 && status < 300 && data) return { ok: true, data };

    const code = data?.error;

    if (SERVER_CODES.includes(code as ApiErrorCode)) return failure(code as ApiErrorCode);

    return failure(status === 429 ? "throttled" : "unavailable");
}

/**
 * Creates the client of the shared back end.
 *
 * Every call sends the session cookie and no custom header, so the browser needs no preflight. It
 * never throws: a network error, a timeout or an unreadable answer come back as failures.
 *
 * @param baseUrl - Origin of the PHP application, without trailing slash
 * @param fetcher - Fetch function, replaced in tests
 * @returns get(file) and post(file, fields, keepalive), keepalive letting a request outlive the page
 */
export function createApi(
    baseUrl: string,
    fetcher: Fetcher = (url, init) => fetch(url, init),
): Api {
    // Sends one request and reads its answer
    const send = async (file: string, init: RequestInit): Promise<ApiResult> => {
        try {
            const response = await fetcher(`${baseUrl}/dex-api/${file}`, {
                ...init,
                credentials: "include",
                cache: "no-store",
            });
            const body: unknown = await response.json().catch(() => null);

            return readAnswer(response.status, body);
        } catch {
            return failure("network");
        }
    };

    return {
        get: (file) => send(file, { method: "GET", signal: AbortSignal.timeout(API_TIMEOUT_MS) }),
        post: (file, fields, keepalive = false) => {
            const body = new URLSearchParams();

            for (const [key, value] of Object.entries(fields)) body.set(key, String(value));

            return send(file, {
                method: "POST",
                body,
                keepalive,
                signal: keepalive ? undefined : AbortSignal.timeout(API_TIMEOUT_MS),
            });
        },
    };
}

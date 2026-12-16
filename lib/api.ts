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
    | "network";

export interface ApiFailure {
    ok: false;
    code: ApiErrorCode;
    message: string;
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

// French message of the failures that carry none, or whose answer is not the JSON of the contract
export const API_MESSAGES: Record<ApiErrorCode, string> = {
    disabled: "Les comptes sont désactivés sur ce serveur.",
    origin: "Le serveur a refusé la demande.",
    auth: "Connectez-vous pour continuer.",
    csrf: "La demande a expiré, réessayez.",
    invalid: "Le serveur a refusé la demande.",
    taken: "Ce nom d’utilisateur est déjà pris.",
    full: "Le nombre maximal est atteint.",
    throttled: "Trop de demandes, patientez un instant avant de réessayer.",
    funds: "Vous n’avez pas assez de pièces.",
    claimed: "Récompense déjà reçue aujourd’hui.",
    notEmpty: "Ce compte a déjà une partie, rien n’a été importé.",
    unavailable: "Le serveur des comptes est indisponible, réessayez plus tard.",
    network: "Le serveur des comptes est injoignable, vérifiez votre connexion puis réessayez.",
};

/**
 * Builds the failure of a code with its usual message.
 *
 * @param code - Error code
 * @param message - French text of the server, the usual one of the code by default
 * @returns The failed result
 */
export function failure(code: ApiErrorCode, message?: string): ApiFailure {
    return { ok: false, code, message: message || API_MESSAGES[code] };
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

    if (typeof code === "string" && Object.hasOwn(API_MESSAGES, code)) {
        const message = typeof data?.message === "string" ? data.message : undefined;

        return failure(code as ApiErrorCode, message);
    }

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

import type { ApiErrorCode } from "./api";
import { FRENCH, type MessageKey } from "./i18n";

export type ErrorContext = "login" | "register" | "team" | "daily" | "booster";

/**
 * Finds the sentence of a refusal of the back end, which the site writes itself.
 *
 * Some codes mean something more precise for what was asked, "auth" on a login is a wrong
 * password for instance. The general sentence of the code is used otherwise.
 *
 * @param code - Code of the refusal
 * @param context - What was asked, when a code can mean something precise
 * @returns The key of the sentence
 */
export function errorKey(code: ApiErrorCode, context?: ErrorContext): MessageKey {
    const precise = `errors.${context}.${code}`;

    return (context && FRENCH.has(precise) ? precise : `errors.${code}`) as MessageKey;
}

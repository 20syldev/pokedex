import { describe, expect, it } from "vitest";

import { createApi, type Fetcher, readAnswer } from "../api";

/**
 * Creates a fetch function that records its calls and answers one fixed response.
 *
 * @param status - HTTP status of the answer
 * @param body - Text of the answer
 * @returns The fetcher and the list of requests it received
 */
function fakeFetch(status: number, body: string) {
    const calls: { url: string; init: RequestInit }[] = [];
    const fetcher: Fetcher = async (url, init) => {
        calls.push({ url, init });

        return new Response(body, { status });
    };

    return { calls, fetcher };
}

describe("readAnswer", () => {
    it("returns the data of a successful answer", () => {
        expect(readAnswer(200, { account: null })).toEqual({ ok: true, data: { account: null } });
    });

    it("keeps the code and the message of the server", () => {
        expect(readAnswer(409, { error: "claimed", message: "Déjà reçu." })).toEqual({
            ok: false,
            code: "claimed",
            message: "Déjà reçu.",
        });
    });

    it("reads a refusal made before PHP from its status", () => {
        expect(readAnswer(429, null)).toMatchObject({ ok: false, code: "throttled" });
        expect(readAnswer(404, null)).toMatchObject({ ok: false, code: "unavailable" });
        expect(readAnswer(403, { error: "surprise" })).toMatchObject({ code: "unavailable" });
    });

    it("refuses a successful status without JSON", () => {
        expect(readAnswer(200, null)).toMatchObject({ ok: false, code: "unavailable" });
    });
});

describe("createApi", () => {
    it("sends the cookie and no custom header", async () => {
        const { calls, fetcher } = fakeFetch(200, '{"account":null}');

        await createApi("https://api.test", fetcher).get("me.php");

        expect(calls[0].url).toBe("https://api.test/dex-api/me.php");
        expect(calls[0].init.credentials).toBe("include");
        expect(calls[0].init.headers).toBeUndefined();
    });

    it("posts the fields as a form", async () => {
        const { calls, fetcher } = fakeFetch(200, "{}");

        await createApi("https://api.test", fetcher).post("earn.php", {
            source: "quiz",
            amount: 12,
        });

        expect(String(calls[0].init.body)).toBe("source=quiz&amount=12");
        expect(calls[0].init.method).toBe("POST");
        expect(calls[0].init.keepalive).toBe(false);
    });

    it("keeps a last send alive after the page", async () => {
        const { calls, fetcher } = fakeFetch(200, "{}");

        await createApi("https://api.test", fetcher).post("seen.php", { ids: "1" }, true);

        expect(calls[0].init.keepalive).toBe(true);
        expect(calls[0].init.signal).toBeUndefined();
    });

    it("answers a network failure instead of throwing", async () => {
        const api = createApi("https://api.test", async () => {
            throw new TypeError("failed to fetch");
        });

        await expect(api.get("me.php")).resolves.toMatchObject({ ok: false, code: "network" });
    });
});

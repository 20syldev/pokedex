import {
    type AccountMemory,
    type AccountState,
    EMPTY_LOCAL_GAME,
    type ImportFields,
    type LocalGame,
    parsePack,
    parseSession,
    parseTeams,
    REMEMBERED_ACCOUNTS,
    type SavedTeam,
    type ServerPack,
    type Session,
} from "./account";
import { type Api, type ApiFailure, type ApiFields, type ApiResult, failure } from "./api";
import {
    type Batch,
    BATCH_KINDS,
    type BatchKind,
    type CoinKind,
    dropCoins,
    EMPTY_OUTBOX,
    landBatch,
    type Outbox,
    pendingCoins,
    pendingOf,
    pendingRecords,
    queueChallenge,
    queueCoins,
    queueRecord,
    queueSeen,
    returnBatch,
    takeBatch,
    takeChallenge,
} from "./outbox";
import type { PersistentStore } from "./store";

export type AccountStatus = "off" | "checking" | "guest" | "member" | "unreachable";

export type AccountNotice = "expired" | "unsent" | "unreachable" | "offline" | "capped";

export type EarnSource = CoinKind | "challenge";

export type Outcome<T = unknown> = ({ ok: true } & T) | { ok: false; message: string };

export interface AccountSnapshot {
    status: AccountStatus;
    username: string;
    server: AccountState | null;
    outbox: Outbox;
    local: LocalGame;
    resolving: boolean;
}

export interface AccountSessionOptions {
    api: Api;
    memory: PersistentStore<AccountMemory>;
    enabled: boolean;
    now?: () => number;
}

export type AccountSession = ReturnType<typeof createAccountSession>;

interface Shelved {
    era: number;
    day: string;
    outbox: Outbox;
}

// Time during which a new look at the session is not worth a request, in milliseconds
export const REFRESH_MS = 60_000;

// Message of an action dropped because the cookie now belongs to another account
export const SWITCHED_MESSAGE = "Un autre compte est maintenant connecté, rien n’a été envoyé.";

/**
 * Keeps the account of the visitor in step with the shared back end.
 *
 * It holds the last state sent by the server and an outbox of what the server does not know yet:
 * coins won, Pokemon seen and quiz records, sent in batches. Requests go one after the other, so an
 * older answer never overwrites a newer one. Every failure leaves the site usable: a visitor who
 * cannot be identified plays as a guest, and what a member could not send waits for the next try.
 * What an account left has not sent stays aside, in memory, until that account comes back.
 *
 * @param options - api is the client of the back end, memory the persisted device-side data, enabled false when no back end is configured, now can be injected for tests
 * @returns The session with its snapshot, subscriptions and every account action
 */
export function createAccountSession({
    api,
    memory,
    enabled,
    now = Date.now,
}: AccountSessionOptions) {
    let status: AccountStatus = enabled ? "checking" : "off";
    let username = "";
    let csrf = "";
    let server: AccountState | null = null;
    let outbox = EMPTY_OUTBOX;
    let era = 0;
    let checkedAt = 0;
    let offline = false;
    let cappedDay = "";
    let draining = false;
    let tail: Promise<unknown> = Promise.resolve();
    let snapshot: AccountSnapshot | null = null;
    let snapshotMemory: AccountMemory | null = null;

    const shelf = new Map<string, Shelved>();
    const listeners = new Set<() => void>();
    const noticeListeners = new Set<(notice: AccountNotice) => void>();
    const waiting: (() => void)[] = [];
    const serverSnapshot: AccountSnapshot = {
        status,
        username: "",
        server: null,
        outbox: EMPTY_OUTBOX,
        local: EMPTY_LOCAL_GAME,
        resolving: false,
    };

    // Tells the components that something changed
    const emit = () => {
        snapshot = null;
        listeners.forEach((listener) => listener());
    };

    const notify = (notice: AccountNotice) =>
        noticeListeners.forEach((listener) => listener(notice));

    // True while a visitor who was logged in is not identified yet, nothing is shown or written then
    const resolving = () => status === "checking" && memory.getSnapshot().member !== "";

    // Runs a request after the previous ones
    const serial = <T>(task: () => Promise<T>): Promise<T> => {
        const result = tail.then(task);

        tail = result.catch(() => undefined);

        return result;
    };

    // Ends the first look at the session and runs what was waiting for it
    const settle = (next: AccountStatus) => {
        status = next;
        snapshot = null;
        waiting.splice(0).forEach((task) => task());
        emit();
    };

    const remember = (member: string) => {
        if (memory.getSnapshot().member !== member) {
            memory.update((current) => ({ ...current, member }));
        }
    };

    // Puts aside what the account being left has not sent, a batch in flight returns if refused
    const shelve = () => {
        if (status !== "member" || !server) return;

        const kept = { ...outbox, flying: EMPTY_OUTBOX.flying, challengeFlying: 0 };

        shelf.set(username, { era, day: server.day, outbox: kept });
    };

    // Gives an account what was put aside for it, a challenge of another day would take today's
    const unshelve = (session: Session): Outbox => {
        const kept = shelf.get(session.username);

        shelf.delete(session.username);

        if (!kept) return EMPTY_OUTBOX;

        return kept.day === session.state.day ? kept.outbox : { ...kept.outbox, challenge: null };
    };

    const adopt = (session: Session) => {
        if (status !== "member" || username !== session.username) {
            shelve();
            outbox = unshelve(session);
            era += 1;
        }

        username = session.username;
        csrf = session.csrf;
        server = session.state;
        offline = false;

        const first = status !== "member";

        status = "member";
        remember(session.username);

        if (first) settle("member");
        else emit();
    };

    const leave = (next: "guest" | "unreachable") => {
        shelve();
        era += 1;
        username = "";
        csrf = "";
        server = null;
        outbox = EMPTY_OUTBOX;
        settle(next);

        if (next === "guest") remember("");
    };

    // Asks the server who the visitor is
    const look = async (): Promise<void> => {
        const answer = await api.get("me.php");
        const session = answer.ok ? parseSession(answer.data) : null;

        checkedAt = now();

        if (session === "guest") {
            const expired = memory.getSnapshot().member !== "";
            const unsent =
                pendingCoins(outbox) > 0 || Object.keys(pendingRecords(outbox)).length > 0;

            leave("guest");

            if (expired) notify(unsent ? "unsent" : "expired");
        } else if (session) {
            adopt(session);
        } else if (status !== "member") {
            const expected = memory.getSnapshot().member !== "" && status === "checking";

            leave("unreachable");

            if (expected) notify("unreachable");
        }
    };

    // Posts with the token of the session, renewing it once when the server refuses it
    const post = async (file: string, fields: ApiFields, keepalive = false): Promise<ApiResult> => {
        const owner = username;
        const answer = await api.post(file, { ...fields, csrf }, keepalive);

        if (answer.ok || (answer.code !== "auth" && answer.code !== "csrf")) return answer;

        await look();

        if (answer.code !== "csrf" || status !== "member") return answer;

        // A cookie now held by another account must not make this request act on it
        if (username !== owner) return failure("csrf", SWITCHED_MESSAGE);

        return api.post(file, { ...fields, csrf }, keepalive);
    };

    // Takes the new state of a session answer
    const store = (data: Record<string, unknown>): boolean => {
        const session = parseSession(data);

        if (!session || session === "guest" || session.username !== username) return false;

        csrf = session.csrf;
        server = session.state;

        return true;
    };

    // A failed send that may work later
    const transient = (answer: ApiFailure) =>
        answer.code === "network" || answer.code === "unavailable" || answer.code === "throttled";

    const sendRecords = async (
        records: [string, number][],
        keepalive: boolean,
    ): Promise<ApiResult> => {
        let answer: ApiResult = failure("invalid");

        for (const [key, score] of records) {
            const [mode, difficulty] = key.split(":");

            answer = await post("records.php", { mode, difficulty, score }, keepalive);

            if (!answer.ok) break;
        }

        return answer;
    };

    // Resolves to true when the server took the batch
    const send = async (batch: Batch, keepalive: boolean): Promise<boolean> => {
        const sentIn = era;
        const answer =
            batch.kind === "seen"
                ? await post("seen.php", { ids: batch.ids.join("-") }, keepalive)
                : batch.kind === "records"
                  ? await sendRecords(batch.records, keepalive)
                  : await post("earn.php", { source: batch.kind, amount: batch.amount }, keepalive);

        // The account was left meanwhile, a batch the server did not take goes back aside
        if (sentIn !== era) {
            const refused =
                !answer.ok &&
                (transient(answer) || answer.code === "auth" || answer.code === "csrf");

            for (const kept of shelf.values()) {
                if (refused && kept.era === sentIn) kept.outbox = returnBatch(kept.outbox, batch);
            }

            return false;
        }

        if (!answer.ok) {
            if (transient(answer)) {
                outbox = returnBatch(outbox, batch);

                if (!offline) notify("offline");

                offline = true;
            } else {
                outbox = landBatch(outbox, batch);

                if (answer.code === "claimed") await look();
            }

            emit();

            return false;
        }

        offline = false;
        outbox = landBatch(outbox, batch);

        if (batch.kind === "seen" && server) {
            const cards = { ...server.cards };

            batch.ids.forEach((id) => (cards[id] ??= 0));
            server = { ...server, cards };
        } else if (batch.kind === "records" && server) {
            const records = { ...server.records };

            batch.records.forEach(([key, score]) => {
                records[key] = Math.max(score, records[key] ?? 0);
            });
            server = { ...server, records };
        } else if (store(answer.data) && answer.data.capped === true) {
            if (batch.kind === "quiz" || batch.kind === "explore") {
                outbox = dropCoins(outbox, batch.kind);
                notify("capped");
            }
        }

        emit();

        return true;
    };

    // Takes and sends every due batch of the given kinds, one after the other
    const drain = async (kinds: readonly BatchKind[], force: boolean): Promise<void> => {
        for (const kind of kinds) {
            let next = status === "member" ? takeBatch(outbox, kind, now(), force) : null;

            // Forced, a kind is emptied: a request takes only so many coins
            while (next) {
                outbox = next.outbox;

                const taken = await send(next.batch, false);

                next = taken ? takeBatch(outbox, kind, now(), force) : null;
            }
        }
    };

    const enter = (file: string, name: string, password: string): Promise<Outcome> =>
        serial(async (): Promise<Outcome> => {
            const answer = await api.post(file, { username: name, password });

            if (!answer.ok) {
                // Already logged in, for example on the PHP site since the page opened
                if (answer.code === "csrf") await look();

                if (status === "member") return { ok: true };

                return { ok: false, message: answer.message };
            }

            const session = parseSession(answer.data);

            if (!session || session === "guest") {
                return { ok: false, message: failure("unavailable").message };
            }

            adopt(session);

            return { ok: true };
        });

    // One call on the saved teams, the answer is always the whole list
    const teamCall = (
        request: () => Promise<ApiResult>,
    ): Promise<Outcome<{ teams: SavedTeam[] }>> =>
        serial(async (): Promise<Outcome<{ teams: SavedTeam[] }>> => {
            const answer = await request();

            if (!answer.ok) {
                if (answer.code === "auth") await look();

                return { ok: false, message: answer.message };
            }

            const teams = parseTeams(answer.data);

            return teams
                ? { ok: true, teams }
                : { ok: false, message: failure("unavailable").message };
        });

    return {
        getSnapshot: (): AccountSnapshot => {
            const current = memory.getSnapshot();

            if (!snapshot || snapshotMemory !== current) {
                snapshotMemory = current;
                snapshot = {
                    status,
                    username,
                    server,
                    outbox,
                    local: current.games[username] ?? EMPTY_LOCAL_GAME,
                    resolving: resolving(),
                };
            }

            return snapshot;
        },
        getServerSnapshot: () => serverSnapshot,
        subscribe: (listener: () => void) => {
            const unsubscribe = memory.subscribe(listener);

            listeners.add(listener);

            return () => {
                unsubscribe();
                listeners.delete(listener);
            };
        },
        onNotice: (listener: (notice: AccountNotice) => void) => {
            noticeListeners.add(listener);

            return () => {
                noticeListeners.delete(listener);
            };
        },
        isMember: () => status === "member",
        isResolving: resolving,
        whenResolved: (task: () => void) => {
            if (resolving()) waiting.push(task);
            else task();
        },
        check: (): Promise<void> => (enabled ? serial(look) : Promise.resolve()),
        refresh: (): Promise<void> => {
            if (!enabled || status === "checking" || now() - checkedAt < REFRESH_MS) {
                return Promise.resolve();
            }

            checkedAt = now();

            return serial(look);
        },
        follow: (): Promise<void> => {
            const { member } = memory.getSnapshot();
            const moved =
                (status === "member" && member !== username) || (status === "guest" && member);

            return moved ? serial(look) : Promise.resolve();
        },
        register: (name: string, password: string) => enter("register.php", name, password),
        login: (name: string, password: string) => enter("login.php", name, password),
        logout: (): Promise<Outcome> =>
            serial(async (): Promise<Outcome> => {
                await drain(BATCH_KINDS, true);

                if (status !== "member") return { ok: true };

                const answer = await post("logout.php", {});

                if (!answer.ok && status === "member") {
                    return { ok: false, message: answer.message };
                }

                if (status === "member") leave("guest");

                return { ok: true };
            }),
        importGame: (fields: ImportFields): Promise<Outcome> =>
            serial(async (): Promise<Outcome> => {
                const answer = await post("import.php", fields);

                if (!answer.ok) {
                    if (answer.code === "notEmpty") await look();

                    return { ok: false, message: answer.message };
                }

                const done = store(answer.data);

                emit();

                return done ? { ok: true } : { ok: false, message: failure("unavailable").message };
            }),
        claimDaily: (): Promise<Outcome<{ granted: number }>> =>
            serial(async (): Promise<Outcome<{ granted: number }>> => {
                const before = server?.coins ?? 0;
                const answer = await post("daily.php", {});

                if (!answer.ok) {
                    if (answer.code === "claimed") await look();

                    return { ok: false, message: answer.message };
                }

                if (!store(answer.data) || !server) {
                    return { ok: false, message: failure("unavailable").message };
                }

                emit();

                return { ok: true, granted: server.coins - before };
            }),
        openBooster: (price: number): Promise<Outcome<{ pack: ServerPack }>> =>
            serial(async (): Promise<Outcome<{ pack: ServerPack }>> => {
                // The balance shown counts coins the server must receive before it can spend them
                if (server && server.coins < price) await drain(["quiz", "explore"], true);

                const answer = await post("booster.php", {});

                if (!answer.ok) {
                    // The pack may have been paid even if its answer was lost
                    if (transient(answer) || answer.code === "funds") await look();

                    return { ok: false, message: answer.message };
                }

                const pack = parsePack(answer.data);

                if (!store(answer.data) || !pack) {
                    return { ok: false, message: failure("unavailable").message };
                }

                emit();

                return { ok: true, pack };
            }),
        earn: (source: EarnSource, amount: number) => {
            if (status !== "member" || !server) return;

            if (source === "challenge") {
                outbox = queueChallenge(outbox, amount);
                emit();

                return;
            }

            const room = server.limits[source] - server.earned[source] - pendingOf(outbox, source);

            if (amount > room && cappedDay !== server.day) {
                cappedDay = server.day;
                notify("capped");
            }

            const next = queueCoins(outbox, source, amount, room);

            if (next === outbox) return;

            outbox = next;
            emit();
        },
        seen: (ids: readonly number[]) => {
            if (status !== "member" || !server) return;

            const { cards } = server;
            const next = queueSeen(
                outbox,
                ids.filter((id) => !(id in cards)),
            );

            if (next === outbox) return;

            outbox = next;
            emit();
        },
        record: (key: string, score: number) => {
            if (status !== "member" || !server || score <= (server.records[key] ?? 0)) return;

            const next = queueRecord(outbox, key, score);

            if (next === outbox) return;

            outbox = next;
            emit();
        },
        keep: (patch: Partial<LocalGame>) => {
            if (status !== "member") return;

            const name = username;

            memory.update((current) => {
                const { [name]: known = EMPTY_LOCAL_GAME, ...others } = current.games;
                const recent = Object.entries(others).slice(1 - REMEMBERED_ACCOUNTS);
                const games = Object.fromEntries([...recent, [name, { ...known, ...patch }]]);

                return { ...current, games };
            });
            emit();
        },
        tick: (): Promise<void> => {
            const due = BATCH_KINDS.some((kind) => takeBatch(outbox, kind, now()));

            if (status !== "member" || draining || !due) return Promise.resolve();

            draining = true;

            return serial(() => drain(BATCH_KINDS, false)).finally(() => {
                draining = false;
            });
        },
        endSession: (kinds: readonly BatchKind[]): Promise<void> => {
            const challenge = kinds.includes("quiz") ? takeChallenge(outbox) : null;

            if (challenge) outbox = challenge.outbox;

            const due = kinds.some((kind) => takeBatch(outbox, kind, now(), true));

            if (status !== "member" || (!challenge && !due)) return Promise.resolve();

            return serial(async () => {
                if (challenge) await send(challenge.batch, false);

                await drain(kinds, true);
            });
        },
        flush: (leaving: boolean) => {
            if (status !== "member") return;

            const challenge = leaving ? takeChallenge(outbox) : null;

            if (challenge) {
                outbox = challenge.outbox;
                void send(challenge.batch, true);
            }

            // Sent at once and not after the others: the page may be gone before their answers
            for (const kind of BATCH_KINDS) {
                let next = takeBatch(outbox, kind, now(), true);

                while (next) {
                    outbox = next.outbox;
                    void send(next.batch, true);
                    next = takeBatch(outbox, kind, now(), true);
                }
            }
        },
        teams: () => teamCall(() => api.get("teams.php")),
        saveTeam: (name: string, ids: readonly number[]) =>
            teamCall(() => post("teams.php", { action: "save", name, ids: ids.join("-") })),
        deleteTeam: (id: number) => teamCall(() => post("teams.php", { action: "delete", id })),
    };
}

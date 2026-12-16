"use client";

import { CircleAlert, Download, RotateCcw, Upload } from "lucide-react";
import { type ChangeEvent, type RefObject, useId, useRef, useState } from "react";

import { ShortText } from "@/components/ShortText";
import { Button } from "@/components/ui/button";
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from "@/components/ui/dialog";
import { useAccount } from "@/hooks/useAccount";
import { collectionStore } from "@/hooks/useCollection";
import { useI18n } from "@/hooks/useI18n";
import { backupFilename, MAX_BACKUP_BYTES, parseBackup, serializeBackup } from "@/lib/backup";
import { collectionCounts, type CollectionState } from "@/lib/collection";
import { downloadText } from "@/lib/download";
import type { MessageKey, Sentence, Translator } from "@/lib/i18n";

interface Pending {
    state: CollectionState;
    fileName: string;
}

// Room given back to the labels at large text on a phone
const NARROW = "max-[14rem]:px-1 max-[14rem]:has-[>svg]:px-1 max-[14rem]:[&>svg]:hidden";

/**
 * Describes a collection in one sentence fragment.
 *
 * @param state - Collection to describe
 * @param i18n - Translator of the language on screen
 * @returns For example "12 caught, 40 seen, 300 coins"
 */
function describe(state: CollectionState, i18n: Translator): string {
    const counts = collectionCounts(state);

    return i18n.t("backup.summary", {
        caught: i18n.t("counts.caught", { count: counts.caught }),
        seen: i18n.t("counts.seen", { count: counts.seen }),
        coins: i18n.t("counts.coins", { count: state.coins }),
    });
}

/**
 * Sends focus back to the button that led to a dialog, since the dialogs are opened from code and not from a Radix trigger.
 *
 * @param event - Close auto focus event of the dialog content, its default focus move is cancelled
 * @param target - Ref of the button to focus
 */
function returnFocus(event: Event, target: RefObject<HTMLButtonElement | null>): void {
    event.preventDefault();
    target.current?.focus();
}

/**
 * Backup section: export to a JSON file, import with validation and a confirmation, and reset.
 *
 * The collection only lives in this browser (localStorage), and the text says so. Import checks the
 * file (size, JSON, app marker, version) and shows the reason of a refusal in an alert region, then asks
 * for confirmation with a comparison of the saved and the current collection before replacing
 * anything. Reset also asks for confirmation in a dialog and advises to export first. Results are
 * announced through a status region that is always in the page. The collection of a member lives on
 * the server, which takes no file back: only the export is offered then.
 */
export function Backup() {
    const inputRef = useRef<HTMLInputElement>(null);
    const importRef = useRef<HTMLButtonElement>(null);
    const resetRef = useRef<HTMLButtonElement>(null);
    const titleId = useId();
    const i18n = useI18n();
    const [error, setError] = useState<MessageKey | null>(null);
    const [message, setMessage] = useState<Sentence | null>(null);
    const [pending, setPending] = useState<Pending | null>(null);
    const [resetOpen, setResetOpen] = useState(false);
    const { username, resolving } = useAccount();
    const member = username !== "" || resolving;

    const exportBackup = () => {
        const name = backupFilename();

        downloadText(name, serializeBackup(collectionStore.getSnapshot()));

        setError(null);
        setMessage(() => (current: Translator) => current.t("backup.exported", { file: name }));
    };

    const chooseFile = async (event: ChangeEvent<HTMLInputElement>) => {
        const input = event.target;
        const file = input.files?.[0];

        input.value = "";

        if (!file) return;

        setMessage(null);

        if (file.size > MAX_BACKUP_BYTES) {
            setError("backup.tooBig");

            return;
        }

        const result = parseBackup(await file.text());

        if (!result.ok) {
            setError(result.error);

            return;
        }

        setError(null);
        setPending({ state: result.state, fileName: file.name });
    };

    const confirmImport = () => {
        if (!pending) return;

        collectionStore.set(pending.state);
        const restored = pending.state;

        setMessage(
            () => (current: Translator) =>
                current.t("backup.restored", { summary: describe(restored, current) }),
        );
        setPending(null);
    };

    const confirmReset = () => {
        collectionStore.reset();
        setError(null);
        setMessage(() => (current: Translator) => current.t("backup.cleared"));
        setResetOpen(false);
    };

    return (
        <section
            aria-labelledby={titleId}
            className="grid gap-3 rounded-3xl border bg-card p-4 shadow-card max-[14rem]:px-2"
        >
            <h2 id={titleId} className="text-xl font-bold max-[14rem]:text-base">
                {i18n.t("backup.title")}
            </h2>
            <p className="text-muted-foreground">
                {member ? i18n.t("backup.member", { name: username }) : i18n.t("backup.guest")}
            </p>
            <div
                className={
                    member
                        ? "grid gap-2 lg:justify-items-start"
                        : "grid gap-2 sm:flex sm:flex-wrap sm:*:grow lg:*:grow-0"
                }
            >
                <Button
                    variant="outline"
                    disabled={resolving}
                    onClick={exportBackup}
                    className={NARROW}
                >
                    <Download aria-hidden="true" />
                    <ShortText
                        full={i18n.t("backup.export")}
                        short={i18n.t("backup.exportShort")}
                        largeOnly
                    />
                </Button>
                {member ? null : (
                    <>
                        <Button
                            ref={importRef}
                            variant="outline"
                            onClick={() => inputRef.current?.click()}
                            className={NARROW}
                        >
                            <Upload aria-hidden="true" />
                            <ShortText
                                full={i18n.t("backup.import")}
                                short={i18n.t("backup.importShort")}
                                largeOnly
                            />
                        </Button>
                        <Button
                            ref={resetRef}
                            variant="destructive"
                            onClick={() => setResetOpen(true)}
                            className={NARROW}
                        >
                            <RotateCcw aria-hidden="true" />
                            {i18n.t("backup.reset")}
                        </Button>
                    </>
                )}
            </div>
            <input
                ref={inputRef}
                type="file"
                accept="application/json,.json"
                onChange={chooseFile}
                hidden
            />
            <p role="status" className="text-sm font-semibold text-success">
                {message ? message(i18n) : null}
            </p>
            <p
                role="alert"
                className="flex items-start gap-2 text-sm font-semibold text-destructive-text"
            >
                {error ? (
                    <>
                        <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
                        <span>{i18n.t(error)}</span>
                    </>
                ) : null}
            </p>
            <Dialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
                <DialogContent onCloseAutoFocus={(event) => returnFocus(event, importRef)}>
                    <DialogHeader>
                        <DialogTitle>{i18n.t("backup.replaceTitle")}</DialogTitle>
                        <DialogDescription>
                            {pending
                                ? i18n.t("backup.replaceText", {
                                      file: pending.fileName,
                                      summary: describe(pending.state, i18n),
                                      current: describe(collectionStore.getSnapshot(), i18n),
                                  })
                                : null}
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setPending(null)}>
                            {i18n.t("common.cancel")}
                        </Button>
                        <Button onClick={confirmImport}>{i18n.t("backup.replace")}</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <Dialog open={resetOpen} onOpenChange={setResetOpen}>
                <DialogContent onCloseAutoFocus={(event) => returnFocus(event, resetRef)}>
                    <DialogHeader>
                        <DialogTitle>{i18n.t("backup.resetTitle")}</DialogTitle>
                        <DialogDescription>{i18n.t("backup.resetText")}</DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setResetOpen(false)}>
                            {i18n.t("common.cancel")}
                        </Button>
                        <Button variant="destructive" onClick={confirmReset}>
                            {i18n.t("backup.erase")}
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </section>
    );
}

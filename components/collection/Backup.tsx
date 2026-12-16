"use client";

import { CircleAlert, Download, RotateCcw, Upload } from "lucide-react";
import { type ChangeEvent, type RefObject, useId, useRef, useState } from "react";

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
import { backupFilename, MAX_BACKUP_BYTES, parseBackup, serializeBackup } from "@/lib/backup";
import { collectionCounts, type CollectionState } from "@/lib/collection";
import { downloadText } from "@/lib/download";
import { formatCount } from "@/lib/format";
import { plural } from "@/lib/progress";

interface Pending {
    state: CollectionState;
    fileName: string;
}

// Room given back to the labels at large text on a phone
const NARROW = "max-[14rem]:px-1 max-[14rem]:has-[>svg]:px-1 max-[14rem]:[&>svg]:hidden";

/**
 * Describes a collection in one French sentence fragment.
 *
 * @param state - Collection to describe
 * @returns For example "12 captures, 40 vus, 300 pieces"
 */
function describe(state: CollectionState): string {
    const counts = collectionCounts(state);

    return `${formatCount(counts.caught)} ${plural(counts.caught, "capturé")}, ${formatCount(counts.seen)} ${plural(counts.seen, "vu")}, ${formatCount(state.coins)} ${plural(state.coins, "pièce")}`;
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
 * file (size, JSON, app marker, version) and shows a French error in an alert region, then asks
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
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [pending, setPending] = useState<Pending | null>(null);
    const [resetOpen, setResetOpen] = useState(false);
    const { username, resolving } = useAccount();
    const member = username !== "" || resolving;

    const exportBackup = () => {
        const name = backupFilename();

        downloadText(name, serializeBackup(collectionStore.getSnapshot()));

        setError("");
        setMessage(`Sauvegarde exportée dans le fichier ${name}.`);
    };

    const chooseFile = async (event: ChangeEvent<HTMLInputElement>) => {
        const input = event.target;
        const file = input.files?.[0];

        input.value = "";

        if (!file) return;

        setMessage("");

        if (file.size > MAX_BACKUP_BYTES) {
            setError("Ce fichier est trop volumineux pour être une sauvegarde.");

            return;
        }

        const result = parseBackup(await file.text());

        if (!result.ok) {
            setError(result.error);

            return;
        }

        setError("");
        setPending({ state: result.state, fileName: file.name });
    };

    const confirmImport = () => {
        if (!pending) return;

        collectionStore.set(pending.state);
        setMessage(`Collection restaurée : ${describe(pending.state)}.`);
        setPending(null);
    };

    const confirmReset = () => {
        collectionStore.reset();
        setError("");
        setMessage("Collection réinitialisée, tout est à zéro.");
        setResetOpen(false);
    };

    return (
        <section
            aria-labelledby={titleId}
            className="grid gap-3 rounded-3xl border bg-card p-4 shadow-card max-[14rem]:px-2"
        >
            <h2 id={titleId} className="text-xl font-bold max-[14rem]:text-base">
                Sauvegarde
            </h2>
            <p className="text-muted-foreground">
                {member
                    ? `Votre collection est enregistrée sur votre compte ${username} : vous la retrouvez sur tous vos appareils. Vous pouvez en exporter une copie, l’import et la réinitialisation restent réservés au jeu sans compte.`
                    : "Votre collection est enregistrée uniquement dans ce navigateur, sur cet appareil (stockage local). Elle n’est envoyée nulle part et disparaît si vous videz les données du site. Exportez un fichier pour la garder ou la transférer sur un autre appareil."}
            </p>
            <div className={member ? "grid gap-2" : "grid gap-2 sm:grid-cols-3"}>
                <Button
                    variant="outline"
                    disabled={resolving}
                    onClick={exportBackup}
                    className={NARROW}
                >
                    <Download aria-hidden="true" />
                    Exporter la sauvegarde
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
                            Importer une sauvegarde
                        </Button>
                        <Button
                            ref={resetRef}
                            variant="destructive"
                            onClick={() => setResetOpen(true)}
                            className={NARROW}
                        >
                            <RotateCcw aria-hidden="true" />
                            Réinitialiser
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
                {message}
            </p>
            <p
                role="alert"
                className="flex items-start gap-2 text-sm font-semibold text-destructive-text"
            >
                {error ? (
                    <>
                        <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
                        <span>{error}</span>
                    </>
                ) : null}
            </p>
            <Dialog open={pending !== null} onOpenChange={(open) => !open && setPending(null)}>
                <DialogContent onCloseAutoFocus={(event) => returnFocus(event, importRef)}>
                    <DialogHeader>
                        <DialogTitle>Remplacer votre collection ?</DialogTitle>
                        <DialogDescription>
                            Le fichier {pending?.fileName} contient{" "}
                            {pending ? describe(pending.state) : ""}. Votre collection actuelle (
                            {describe(collectionStore.getSnapshot())}) sera remplacée.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setPending(null)}>
                            Annuler
                        </Button>
                        <Button onClick={confirmImport}>Remplacer ma collection</Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
            <Dialog open={resetOpen} onOpenChange={setResetOpen}>
                <DialogContent onCloseAutoFocus={(event) => returnFocus(event, resetRef)}>
                    <DialogHeader>
                        <DialogTitle>Réinitialiser la collection ?</DialogTitle>
                        <DialogDescription>
                            Tous vos Pokémon vus et capturés ainsi que vos pièces seront effacés de
                            cet appareil. Cette action est définitive : pensez à exporter une
                            sauvegarde avant.
                        </DialogDescription>
                    </DialogHeader>
                    <DialogFooter>
                        <Button variant="outline" onClick={() => setResetOpen(false)}>
                            Annuler
                        </Button>
                        <Button variant="destructive" onClick={confirmReset}>
                            Tout effacer
                        </Button>
                    </DialogFooter>
                </DialogContent>
            </Dialog>
        </section>
    );
}

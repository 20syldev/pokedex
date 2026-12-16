"use client";

import dynamic from "next/dynamic";
import { Dialog as DialogPrimitive } from "radix-ui";
import { useEffect, useState } from "react";

import { Text } from "@/components/Text";
import {
    Dialog,
    DialogDescription,
    DialogOverlay,
    DialogPortal,
    DialogTitle,
} from "@/components/ui/dialog";
import { COMMAND_EVENT } from "@/lib/command";

/**
 * Lazy client-only command menu, so cmdk and the full dataset load on first open only.
 */
const CommandMenu = dynamic(
    () => import("@/components/command/CommandMenu").then((module) => module.CommandMenu),
    {
        ssr: false,
        loading: () => (
            <p className="p-6 text-center text-sm font-semibold">
                <Text id="common.loading" />
            </p>
        ),
    },
);

/**
 * Global quick search dialog, opened by Ctrl+K, Cmd+K or any call to openCommandPalette.
 *
 * Mounted once in the root layout. Only this shell (a key listener and a Radix dialog) is in the
 * shared bundle: the menu itself, which needs the full Pokemon dataset and cmdk, is loaded the
 * first time the dialog opens, so no other page pays for it. The dialog is modal, traps focus,
 * closes on Escape and returns focus to the button that opened it. It stays near the top of
 * the screen so the on-screen keyboard does not hide the results.
 */
export function CommandPalette() {
    const [open, setOpen] = useState(false);

    useEffect(() => {
        const onKey = (event: KeyboardEvent) => {
            if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
                event.preventDefault();
                setOpen((current) => !current);
            }
        };
        const onOpen = () => setOpen(true);

        window.addEventListener("keydown", onKey);
        window.addEventListener(COMMAND_EVENT, onOpen);

        return () => {
            window.removeEventListener("keydown", onKey);
            window.removeEventListener(COMMAND_EVENT, onOpen);
        };
    }, []);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogPortal>
                <DialogOverlay />
                <DialogPrimitive.Content className="fixed inset-x-3 top-[max(0.75rem,env(safe-area-inset-top))] z-50 mx-auto flex max-h-[calc(100dvh-1.5rem)] w-auto max-w-xl flex-col overflow-hidden rounded-3xl border-2 bg-popover text-popover-foreground shadow-lift data-[state=closed]:motion-safe:animate-out data-[state=closed]:motion-safe:fade-out-0 data-[state=closed]:motion-safe:zoom-out-95 data-[state=open]:motion-safe:animate-in data-[state=open]:motion-safe:fade-in-0 data-[state=open]:motion-safe:zoom-in-95 data-[state=open]:motion-safe:slide-in-from-top-4 sm:top-[12dvh]">
                    <DialogTitle className="sr-only">
                        <Text id="command.title" />
                    </DialogTitle>
                    <DialogDescription className="sr-only">
                        <Text id="command.help" />
                    </DialogDescription>
                    <CommandMenu onNavigate={() => setOpen(false)} />
                </DialogPrimitive.Content>
            </DialogPortal>
        </Dialog>
    );
}

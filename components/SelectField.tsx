"use client";

import { Check, ChevronDown } from "lucide-react";
import { Popover } from "radix-ui";
import { type KeyboardEvent, useId, useRef, useState } from "react";

import { matchOption, moveOption, TYPE_AHEAD_MS } from "@/lib/listbox";
import { cn } from "@/lib/utils";

interface SelectFieldProps<T extends string> {
    label: string;
    value: T;
    options: readonly { value: T; label: string }[];
    onChange: (value: T) => void;
    labelClassName?: string;
    className?: string;
}

/**
 * Single choice in a list: a labelled button that shows the choice and opens a listbox.
 *
 * The list is a modal popover, so it also works over the filter sheet of a phone. It takes the
 * focus on the chosen option, the arrows, Home, End and typed letters move in it, Enter or Space
 * chooses, Escape, Tab or a tap outside close it, and the focus returns to the button. A lone space
 * chooses like Enter, inside a typed search it is a letter. The chosen option carries a check mark
 * and aria-selected.
 *
 * @param label - Visible name of the field
 * @param value - Chosen value
 * @param options - Choices in order
 * @param onChange - Called with the chosen value
 * @param labelClassName - Extra classes for the label
 * @param className - Extra classes for the whole field
 * @returns The labelled field
 */
export function SelectField<T extends string>({
    label,
    value,
    options,
    onChange,
    labelClassName,
    className,
}: SelectFieldProps<T>) {
    const id = useId();
    const labelId = `${id}-label`;
    const valueId = `${id}-value`;
    const [open, setOpen] = useState(false);
    const listRef = useRef<HTMLDivElement>(null);
    const typedRef = useRef({ text: "", at: 0 });
    const chosen = Math.max(
        0,
        options.findIndex((option) => option.value === value),
    );

    const rows = () => [
        ...(listRef.current?.querySelectorAll<HTMLButtonElement>('[role="option"]') ?? []),
    ];

    const handleListKeys = (event: KeyboardEvent<HTMLDivElement>) => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;

        if (event.key === "Tab") {
            event.preventDefault();
            setOpen(false);

            return;
        }

        const all = rows();
        const current = all.indexOf(document.activeElement as HTMLButtonElement);
        const typed = typedRef.current;
        const fresh = event.timeStamp - typed.at > TYPE_AHEAD_MS;
        let next = moveOption(current, event.key, all.length);

        if (next === null) {
            if (event.key.length !== 1 || (event.key === " " && fresh)) return;

            typed.text = fresh ? event.key : typed.text + event.key;
            typed.at = event.timeStamp;
            next = matchOption(
                options.map((option) => option.label),
                current,
                typed.text,
            );
        }

        event.preventDefault();

        if (next !== null) all[next]?.focus();
    };

    return (
        <div className={cn("grid min-w-0 gap-1.5", className)}>
            <label
                id={labelId}
                htmlFor={id}
                className={cn("text-sm font-semibold", labelClassName)}
            >
                {label}
            </label>
            <Popover.Root modal open={open} onOpenChange={setOpen}>
                <Popover.Trigger asChild>
                    <button
                        id={id}
                        type="button"
                        aria-haspopup="listbox"
                        aria-labelledby={`${labelId} ${valueId}`}
                        onKeyDown={(event) => {
                            if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;

                            event.preventDefault();
                            setOpen(true);
                        }}
                        className="press group flex min-h-12 w-full items-center justify-between gap-3 rounded-xl border-[1.5px] border-input bg-card py-2 pr-4 pl-4 text-left text-base font-medium max-[14rem]:gap-1 max-[14rem]:px-2 max-[14rem]:text-sm hover:border-foreground hover:bg-secondary active:bg-secondary-press"
                    >
                        <span id={valueId} className="min-w-0">
                            {options[chosen]?.label}
                        </span>
                        <ChevronDown
                            aria-hidden="true"
                            className="size-5 shrink-0 transition-[rotate,color] group-hover:text-primary-text group-data-[state=open]:rotate-180"
                        />
                    </button>
                </Popover.Trigger>
                <Popover.Portal>
                    <Popover.Content
                        align="start"
                        sideOffset={6}
                        collisionPadding={12}
                        aria-labelledby={labelId}
                        onOpenAutoFocus={(event) => {
                            event.preventDefault();
                            rows()[chosen]?.focus();
                        }}
                        className="z-50 flex max-h-(--radix-popover-content-available-height) w-(--radix-popover-trigger-width) min-w-[min(14rem,calc(100vw-1.5rem))] flex-col overflow-hidden rounded-2xl border-2 bg-popover text-popover-foreground shadow-lift data-[state=closed]:motion-safe:animate-out data-[state=closed]:motion-safe:fade-out-0 data-[state=open]:motion-safe:animate-in data-[state=open]:motion-safe:fade-in-0 data-[state=open]:motion-safe:zoom-in-95"
                    >
                        <div
                            ref={listRef}
                            role="listbox"
                            aria-labelledby={labelId}
                            onKeyDown={handleListKeys}
                            className="grid gap-1 overflow-y-auto overscroll-contain p-1.5"
                        >
                            {options.map((option, index) => (
                                <button
                                    key={option.value}
                                    type="button"
                                    role="option"
                                    aria-selected={index === chosen}
                                    tabIndex={index === chosen ? 0 : -1}
                                    onClick={() => {
                                        onChange(option.value);
                                        setOpen(false);
                                    }}
                                    className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left text-base font-medium focus-visible:-outline-offset-3 hover:bg-secondary active:bg-secondary-press aria-selected:bg-secondary aria-selected:font-bold"
                                >
                                    <span className="min-w-0">{option.label}</span>
                                    {index === chosen ? (
                                        <Check
                                            aria-hidden="true"
                                            className="size-5 shrink-0 text-primary-text"
                                        />
                                    ) : null}
                                </button>
                            ))}
                        </div>
                    </Popover.Content>
                </Popover.Portal>
            </Popover.Root>
        </div>
    );
}

import type { LucideIcon } from "lucide-react";
import { Circle, CircleCheck } from "lucide-react";

import { cn } from "@/lib/utils";

export interface RadioCardOption<T extends string> {
    value: T;
    label: string;
    description?: string;
    detail?: string;
    icon?: LucideIcon;
}

interface RadioCardsProps<T extends string> {
    legend: string;
    name: string;
    value: T;
    options: readonly RadioCardOption<T>[];
    onChange: (value: T) => void;
    layout?: "stack" | "wrap";
    className?: string;
}

/**
 * Single choice among a few options, drawn as large tappable cards on top of native radio buttons.
 *
 * The radios keep the platform behavior for free: arrow keys move the choice, Tab leaves the group,
 * the legend names it. The chosen card shows a filled check and a colored border, so the state is
 * never carried by color alone. In the stack layout each card is at least 56 px tall, in the wrap
 * layout (filters) at least 44 px and the cards flow on several lines at 320 px.
 *
 * @param legend - Visible name of the group, announced with each option
 * @param name - Shared name of the radio inputs, unique on the page
 * @param value - Currently chosen option value
 * @param options - Choices with label, optional description, optional detail text on the right (a count or a record) and optional icon
 * @param onChange - Called with the value of the option the visitor picked
 * @param layout - "stack" for one card per line with descriptions (default), "wrap" for compact chips
 * @param className - Extra classes for the fieldset
 */
export function RadioCards<T extends string>({
    legend,
    name,
    value,
    options,
    onChange,
    layout = "stack",
    className,
}: RadioCardsProps<T>) {
    const stacked = layout === "stack";

    return (
        <fieldset className={cn("grid min-w-0 gap-2", className)}>
            <legend className="mb-1 text-sm font-bold">{legend}</legend>
            <div className={cn("flex gap-2", stacked ? "flex-col" : "flex-wrap")}>
                {options.map((option) => {
                    const Icon = option.icon;

                    return (
                        <label
                            key={option.value}
                            className={cn(
                                "press group/radio relative flex cursor-pointer items-center gap-3 rounded-2xl border-2 bg-card px-3.5 transition-[background-color,border-color,translate,scale] has-checked:border-primary-text has-checked:bg-secondary has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-ring hover:border-primary-text/60 hover:bg-secondary active:bg-secondary-press",
                                stacked ? "min-h-14 py-2.5" : "min-h-11 py-1.5",
                            )}
                        >
                            <input
                                type="radio"
                                name={name}
                                value={option.value}
                                checked={option.value === value}
                                onChange={() => onChange(option.value)}
                                className="sr-only"
                            />
                            {stacked ? (
                                <>
                                    <span
                                        aria-hidden="true"
                                        className="grid shrink-0 place-items-center"
                                    >
                                        <Circle className="size-5 text-input group-has-checked/radio:hidden" />
                                        <CircleCheck className="hidden size-5 text-primary-text group-has-checked/radio:block group-has-checked/radio:pop" />
                                    </span>
                                    {Icon ? (
                                        <Icon aria-hidden="true" className="size-5 shrink-0" />
                                    ) : null}
                                </>
                            ) : (
                                <span
                                    aria-hidden="true"
                                    className="grid shrink-0 *:col-start-1 *:row-start-1"
                                >
                                    {Icon ? (
                                        <Icon className="size-5 transition-[opacity,scale] duration-200 group-has-checked/radio:scale-50 group-has-checked/radio:opacity-0" />
                                    ) : null}
                                    <CircleCheck className="size-5 scale-50 text-primary-text opacity-0 transition-[opacity,scale] duration-200 group-has-checked/radio:scale-100 group-has-checked/radio:opacity-100" />
                                </span>
                            )}
                            <span className="min-w-0 flex-1">
                                <span className="block leading-tight font-semibold">
                                    {option.label}
                                </span>
                                {option.description ? (
                                    <span className="mt-0.5 block text-sm leading-snug text-muted-foreground">
                                        {option.description}
                                    </span>
                                ) : null}
                            </span>
                            {option.detail ? (
                                <span className="shrink-0 text-sm font-semibold text-muted-foreground tabular-nums">
                                    {option.detail}
                                </span>
                            ) : null}
                        </label>
                    );
                })}
            </div>
        </fieldset>
    );
}

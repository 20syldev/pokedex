import type { LucideIcon } from "lucide-react";
import { Circle, CircleCheck } from "lucide-react";
import { RadioGroup } from "radix-ui";
import { useId } from "react";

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
    value: T;
    options: readonly RadioCardOption<T>[];
    onChange: (value: T) => void;
    layout?: "stack" | "wrap" | "grid";
    className?: string;
}

/**
 * Single choice among a few options, drawn as large tappable cards that are radio buttons.
 *
 * The group is one Tab stop, the arrows move the choice and the visible legend names it. The chosen
 * card shows a filled check and a colored border, so the state is never carried by color alone. In
 * the stack and grid layouts each card is at least 56 px tall, the grid putting two per line from
 * 640 px. In the wrap layout (filters) they are at least 44 px and flow on several lines at 320 px.
 *
 * @param legend - Visible name of the group
 * @param value - Currently chosen option value
 * @param options - Choices with label, optional description, optional detail text on the right (a count or a record) and optional icon
 * @param onChange - Called with the value of the option the visitor picked
 * @param layout - "stack" for one card per line with descriptions (default), "grid" for the same cards in two columns, "wrap" for compact chips
 * @param className - Extra classes for the whole block
 * @returns The titled radio group
 */
export function RadioCards<T extends string>({
    legend,
    value,
    options,
    onChange,
    layout = "stack",
    className,
}: RadioCardsProps<T>) {
    const id = useId();
    const stacked = layout !== "wrap";

    return (
        <div className={cn("grid min-w-0 gap-2", className)}>
            <p id={id} className="mb-1 font-heading text-sm font-bold">
                {legend}
            </p>
            <RadioGroup.Root
                aria-labelledby={id}
                value={value}
                onValueChange={(next) => onChange(next as T)}
                className={cn(
                    "flex gap-2",
                    layout === "stack" && "flex-col",
                    layout === "wrap" && "flex-wrap",
                    layout === "grid" && "flex-col sm:grid sm:grid-cols-2",
                )}
            >
                {options.map((option) => {
                    const Icon = option.icon;
                    const labelId = `${id}-${option.value}-label`;
                    const detailId = `${id}-${option.value}-detail`;
                    const descriptionId = `${id}-${option.value}-description`;

                    return (
                        <RadioGroup.Item
                            key={option.value}
                            value={option.value}
                            aria-labelledby={
                                option.detail ? `${labelId} ${detailId}` : `${labelId}`
                            }
                            aria-describedby={option.description ? descriptionId : undefined}
                            className={cn(
                                "press group/radio relative flex items-center gap-3 rounded-2xl border-2 bg-card px-3.5 text-left transition-[background-color,border-color,translate,scale] data-[state=checked]:border-primary-text data-[state=checked]:bg-secondary hover:border-primary-text/60 hover:bg-secondary active:bg-secondary-press",
                                stacked
                                    ? "min-h-14 py-2.5 max-[28rem]:flex-wrap max-[28rem]:gap-y-1 max-[18rem]:flex-col max-[18rem]:items-start max-[18rem]:gap-1 max-[18rem]:px-2"
                                    : "min-h-11 max-w-full flex-wrap py-1.5 max-[14rem]:w-full max-[14rem]:px-2",
                            )}
                        >
                            {stacked ? (
                                <>
                                    <span
                                        aria-hidden="true"
                                        className="grid shrink-0 place-items-center"
                                    >
                                        <Circle className="size-5 text-input group-data-[state=checked]/radio:hidden" />
                                        <CircleCheck className="hidden size-5 text-primary-text group-data-[state=checked]/radio:block group-data-[state=checked]/radio:pop" />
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
                                        <Icon className="size-5 transition-[opacity,scale] duration-200 group-data-[state=checked]/radio:scale-50 group-data-[state=checked]/radio:opacity-0" />
                                    ) : null}
                                    <CircleCheck className="size-5 scale-50 text-primary-text opacity-0 transition-[opacity,scale] duration-200 group-data-[state=checked]/radio:scale-100 group-data-[state=checked]/radio:opacity-100" />
                                </span>
                            )}
                            <span className="min-w-0 flex-1">
                                <span id={labelId} className="block leading-tight font-semibold">
                                    {option.label}
                                </span>
                                {option.description ? (
                                    <span
                                        id={descriptionId}
                                        className="mt-0.5 block text-sm leading-snug text-muted-foreground"
                                    >
                                        {option.description}
                                    </span>
                                ) : null}
                            </span>
                            {option.detail ? (
                                <span
                                    id={detailId}
                                    className={cn(
                                        "shrink-0 text-sm font-semibold text-muted-foreground tabular-nums",
                                        stacked
                                            ? "max-[28rem]:w-full max-[28rem]:pl-8 max-[18rem]:pl-0"
                                            : "max-[14rem]:w-full max-[14rem]:pl-7",
                                    )}
                                >
                                    {option.detail}
                                </span>
                            ) : null}
                        </RadioGroup.Item>
                    );
                })}
            </RadioGroup.Root>
        </div>
    );
}

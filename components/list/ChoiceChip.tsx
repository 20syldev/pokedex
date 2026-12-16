import { Check } from "lucide-react";
import { Checkbox, RadioGroup } from "radix-ui";
import type { ReactNode } from "react";

import { TypeIcon } from "@/components/TypeIcon";
import { cn } from "@/lib/utils";
import type { PokemonType } from "@/types/pokemon";

type ChoiceChipProps = {
    type?: PokemonType;
    children: ReactNode;
    className?: string;
} & (
    | { kind: "checkbox"; checked: boolean; onChange: (checked: boolean) => void }
    | { kind: "radio"; value: string }
);

interface ChipRadiosProps<T extends string> {
    value: T;
    onChange: (value: T) => void;
    label?: string;
    labelledBy?: string;
    children: ReactNode;
}

/**
 * Pill that is a checkbox, or a radio button inside ChipRadios, with a 44 px target.
 *
 * The selected state shows as a check mark, a different border and an inverted fill, never as color
 * alone. With a type the chip carries the type icon, the check sits on the icon so the chip keeps
 * its width, and the selected fill is the type color.
 *
 * @param props - "kind" tells a checkbox (checked, onChange) from a radio (value), "type" colors the
 * chip, "children" is the visible label and the accessible name, "className" adds classes
 * @returns The chip button
 */
export function ChoiceChip(props: ChoiceChipProps) {
    const { type, children, className } = props;
    const classes = cn(
        "press group/chip inline-flex min-h-11 items-center gap-2 rounded-full border-2 border-input bg-card px-4 text-left text-sm font-semibold transition-[color,background-color,border-color,translate,scale] select-none hover:border-foreground hover:bg-secondary active:bg-secondary-press",
        "data-[state=checked]:border-foreground data-[state=checked]:bg-foreground data-[state=checked]:text-background",
        "data-[state=checked]:hover:border-primary-text data-[state=checked]:hover:bg-foreground data-[state=checked]:active:bg-foreground",
        type &&
            "pl-2.5 data-[state=checked]:bg-type data-[state=checked]:text-on-type data-[state=checked]:hover:bg-type data-[state=checked]:active:bg-type",
        className,
    );
    const content = (
        <>
            {type ? (
                <span className="relative inline-flex">
                    <TypeIcon type={type} className="size-6 [&>svg]:size-3.5" />
                    <span
                        aria-hidden="true"
                        className="absolute -top-1.5 -right-1.5 hidden size-4 place-items-center rounded-full bg-foreground text-background group-data-[state=checked]/chip:grid group-data-[state=checked]/chip:pop"
                    >
                        <Check className="size-3" strokeWidth={3} />
                    </span>
                </span>
            ) : (
                <Check
                    aria-hidden="true"
                    className="hidden size-4 shrink-0 group-data-[state=checked]/chip:block group-data-[state=checked]/chip:pop"
                />
            )}
            <span>{children}</span>
        </>
    );

    if (props.kind === "radio") {
        return (
            <RadioGroup.Item value={props.value} data-type={type} className={classes}>
                {content}
            </RadioGroup.Item>
        );
    }

    return (
        <Checkbox.Root
            checked={props.checked}
            onCheckedChange={(checked) => props.onChange(checked === true)}
            data-type={type}
            className={classes}
        >
            {content}
        </Checkbox.Root>
    );
}

/**
 * Group of radio chips: one Tab stop, the arrows move the choice, the chips wrap.
 *
 * @param value - Chosen value
 * @param onChange - Called with the value picked
 * @param label - Name of the group when no visible text names it
 * @param labelledBy - Id of the visible text that names the group
 * @param children - ChoiceChip elements of kind "radio"
 * @returns The radio group
 */
export function ChipRadios<T extends string>({
    value,
    onChange,
    label,
    labelledBy,
    children,
}: ChipRadiosProps<T>) {
    return (
        <RadioGroup.Root
            value={value}
            onValueChange={(next) => onChange(next as T)}
            aria-label={label}
            aria-labelledby={labelledBy}
            className="flex flex-wrap gap-2"
        >
            {children}
        </RadioGroup.Root>
    );
}

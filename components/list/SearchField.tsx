import { Search, X } from "lucide-react";
import { useRef } from "react";

import { useI18n } from "@/hooks/useI18n";
import { cn } from "@/lib/utils";

interface SearchFieldProps {
    id: string;
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
}

/**
 * Search input with a leading icon and a 48 px clear button, 16 px text so phones never zoom in.
 *
 * Its visible label lives in the page (the id is the label target). Typing never submits, the
 * results follow the text. The browser's own clear icon is hidden in favour of the 48 px one,
 * which gives the focus back to the field.
 *
 * @param id - Id of the input, targeted by the visible label
 * @param value - Current text
 * @param onChange - Called with the new text on every edit
 * @param placeholder - Hint shown while the field is empty
 * @returns The field
 */
export function SearchField({ id, value, onChange, placeholder }: SearchFieldProps) {
    const inputRef = useRef<HTMLInputElement>(null);
    const i18n = useI18n();

    return (
        <div className="relative min-w-0 flex-1">
            <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-primary-text"
            />
            <input
                ref={inputRef}
                id={id}
                type="search"
                inputMode="search"
                enterKeyHint="search"
                autoComplete="off"
                autoCorrect="off"
                autoCapitalize="off"
                spellCheck={false}
                placeholder={placeholder ?? i18n.t("common.name")}
                value={value}
                onChange={(event) => onChange(event.target.value)}
                className={cn(
                    "h-12 w-full min-w-0 rounded-full border-[1.5px] border-input bg-card pl-12 text-base font-medium shadow-xs hover:border-foreground placeholder:text-muted-foreground [&::-webkit-search-cancel-button]:hidden",
                    value === "" ? "pr-4" : "pr-12",
                )}
            />
            {value !== "" ? (
                <button
                    type="button"
                    onClick={() => {
                        onChange("");
                        inputRef.current?.focus();
                    }}
                    className="press absolute top-0 right-0 grid size-12 animate-in place-items-center rounded-full text-foreground zoom-in-75 fade-in-0 hover:bg-secondary active:bg-secondary-press"
                >
                    <X aria-hidden="true" className="size-5" />
                    <span className="sr-only">{i18n.t("common.searchClear")}</span>
                </button>
            ) : null}
        </div>
    );
}

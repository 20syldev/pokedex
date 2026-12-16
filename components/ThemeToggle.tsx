"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuRadioGroup,
    DropdownMenuRadioItem,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useI18n } from "@/hooks/useI18n";
import { cn } from "@/lib/utils";

interface ThemeToggleProps {
    className?: string;
}

/**
 * Theme picker (light, dark, system) as a dropdown menu with radio items.
 *
 * Both icons are in the markup and switched by the dark variant, so the trigger needs no mounted
 * state and cannot flash. The menu items are 44 px tall for thumbs.
 *
 * @param className - Extra classes for the trigger, used to restyle it on the red shell
 */
export function ThemeToggle({ className }: ThemeToggleProps) {
    const i18n = useI18n();
    const { theme, setTheme } = useTheme();

    return (
        <DropdownMenu modal={false}>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="outline"
                    size="icon-lg"
                    aria-label={i18n.t("theme.choose")}
                    className={cn("group shrink-0", className)}
                >
                    <Sun
                        className="size-5 transition-[rotate] group-hover:turn dark:hidden"
                        aria-hidden="true"
                    />
                    <Moon
                        className="hidden size-5 transition-[rotate] group-hover:tilt dark:block"
                        aria-hidden="true"
                    />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                <DropdownMenuRadioGroup value={theme ?? "system"} onValueChange={setTheme}>
                    <DropdownMenuRadioItem value="light">
                        <Sun aria-hidden="true" />
                        {i18n.t("theme.light")}
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="dark">
                        <Moon aria-hidden="true" />
                        {i18n.t("theme.dark")}
                    </DropdownMenuRadioItem>
                    <DropdownMenuRadioItem value="system">
                        <Monitor aria-hidden="true" />
                        {i18n.t("theme.system")}
                    </DropdownMenuRadioItem>
                </DropdownMenuRadioGroup>
            </DropdownMenuContent>
        </DropdownMenu>
    );
}

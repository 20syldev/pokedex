import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merges conditional class names and resolves Tailwind conflicts (last one wins).
 *
 * @param inputs - Class values accepted by clsx (strings, arrays, objects, falsy values)
 * @returns A single class string with conflicting utilities removed
 */
export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

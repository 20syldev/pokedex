import { splitPhrase } from "@/lib/typography";

interface PhraseProps {
    children: string;
}

/**
 * A French sentence that wraps between words only, never inside "possède-t-il" or "Ho-Oh".
 *
 * @param children - Sentence to draw
 * @returns The text, its hyphenated words held on one line
 */
export function Phrase({ children }: PhraseProps) {
    return splitPhrase(children).map((part, index) =>
        part.whole ? (
            <span key={index} className="whitespace-nowrap">
                {part.text}
            </span>
        ) : (
            part.text
        ),
    );
}

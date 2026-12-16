import { ENGLISH_PLAIN_WORDS, maskClue } from "./clue";
import { formatCount, formatHeight, formatMultiplier, formatWeight, typeName } from "./format";
import type { Translator } from "./i18n";
import type { QuizFact } from "./quizFacts";
import type { GameQuestion, QuizChoice } from "./quizQuestions";
import { multiplier, POKEMON_TYPES } from "./typechart";

/**
 * Masks the English description of a Pokemon the way the French one was on the server.
 *
 * Every description is kept, however many words are hidden: the question was already chosen from
 * the French facts. The article before a mask loses its "n", which would tell that the hidden name
 * starts with a vowel.
 *
 * @param subject - Pokemon the question is about
 * @param facts - Every fact sheet, to find the names of its family
 * @param i18n - Translator of the language on screen
 * @returns The masked description, null when the language has none
 */
function englishClue(
    subject: QuizFact,
    facts: readonly QuizFact[],
    i18n: Translator,
): string | null {
    const flavor = i18n.texts?.pokemon[subject.id - 1]?.[2];

    if (!flavor) return null;

    const family = facts.filter((fact) => fact.family === subject.family).map(i18n.name);
    const clue = maskClue(flavor, family, ENGLISH_PLAIN_WORDS, 1);

    return clue?.replace(/\b([Aa])n (?=\?)/g, "$1 ") ?? null;
}

/**
 * Writes a question in the language on screen.
 *
 * Questions are always drawn from the French facts, so that the daily challenge asks everybody the
 * same ones: only their words change here, never their choices, their order or their answer.
 *
 * @param question - Question as it was drawn, in French
 * @param facts - Every fact sheet, see buildQuizFacts
 * @param i18n - Translator of the language on screen
 * @returns The same question in that language, untouched in French
 */
export function localizeQuestion(
    question: GameQuestion,
    facts: readonly QuizFact[],
    i18n: Translator,
): GameQuestion {
    if (i18n.lang === "fr") return question;

    const { kind, subject } = question;
    const sheet = (id: number) => facts.find((fact) => fact.id === id);
    const name = i18n.name(subject);

    const detail = (choice: QuizChoice): string | null => {
        if (choice.detail === null) return null;

        if (kind === "weakness") {
            const factor = multiplier(POKEMON_TYPES[choice.id]!, subject.types);

            return formatMultiplier(factor, i18n.lang);
        }

        const fact = sheet(choice.id)!;

        if (kind === "heaviest") return formatWeight(fact.weight, i18n.lang);
        if (kind === "tallest") return formatHeight(fact.height, i18n.lang);

        return formatCount(fact.total, i18n.lang);
    };

    return {
        ...question,
        subject: {
            ...subject,
            name,
            clue: subject.clue === null ? null : englishClue(subject, facts, i18n),
        },
        prompt: i18n.t(`quiz.prompts.${kind}`, { name }),
        choices: question.choices.map((choice) => ({
            ...choice,
            label: choice.type
                ? typeName(choice.type, i18n)
                : i18n.name({ id: choice.id, name: choice.label }),
            detail: detail(choice),
        })),
    };
}

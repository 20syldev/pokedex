"use client";

import { CircleAlert, LoaderCircle, LogIn, UserPlus } from "lucide-react";
import { type FormEvent, useId, useRef, useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { account } from "@/hooks/useAccount";
import { useI18n } from "@/hooks/useI18n";
import { checkCredentials, PASSWORD_MAX, PASSWORD_MIN } from "@/lib/account";
import { errorKey } from "@/lib/errors";
import type { Message, MessageKey } from "@/lib/i18n";

interface AccountFormProps {
    mode: "login" | "register";
}

interface FieldProps {
    name: "username" | "password" | "confirmation";
    label: string;
    autoComplete: string;
    hint?: string;
    error?: string;
}

/**
 * One labelled field of the account forms, with its hint and its error.
 *
 * @param name - Field name, the two passwords are masked
 * @param label - Visible label
 * @param autoComplete - Value for password managers
 * @param hint - Rule shown under the field
 * @param error - Message of a refused value
 */
function Field({ name, label, autoComplete, hint, error }: FieldProps) {
    const id = useId();
    const i18n = useI18n();
    const described = [hint ? `${id}-hint` : "", error ? `${id}-error` : ""].join(" ").trim();

    return (
        <div className="grid gap-1.5">
            <Label htmlFor={id}>{label}</Label>
            <Input
                id={id}
                name={name}
                type={name === "username" ? "text" : "password"}
                autoComplete={autoComplete}
                autoCapitalize="off"
                spellCheck={false}
                maxLength={name === "username" ? 20 : undefined}
                required
                aria-invalid={error ? true : undefined}
                aria-describedby={described || undefined}
            />
            {hint ? (
                <p id={`${id}-hint`} className="text-sm text-muted-foreground">
                    {hint}
                </p>
            ) : null}
            {error ? (
                <p id={`${id}-error`} className="text-sm font-semibold text-destructive-text">
                    {i18n.t("account.error", { message: error })}
                </p>
            ) : null}
        </div>
    );
}

/**
 * Sign in or account creation form, checked in the page with the rules of the server, then sent.
 *
 * A refused field takes the focus, so its message is read with it. A refusal of the server is
 * written in an alert region. The button keeps the focus while the answer is awaited.
 *
 * @param mode - "login" to sign in, "register" to create an account
 */
export function AccountForm({ mode }: AccountFormProps) {
    const formRef = useRef<HTMLFormElement>(null);
    const [errors, setErrors] = useState<ReturnType<typeof checkCredentials>>({});
    const [message, setMessage] = useState<MessageKey | null>(null);
    const i18n = useI18n();
    const [sending, setSending] = useState(false);
    const register = mode === "register";

    const submit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();

        if (sending) return;

        const data = new FormData(event.currentTarget);
        const fields = {
            username: String(data.get("username") ?? "").trim(),
            password: String(data.get("password") ?? ""),
            confirmation: String(data.get("confirmation") ?? ""),
        };
        const wrong = checkCredentials(mode, fields);
        const first = Object.keys(wrong)[0];

        setErrors(wrong);
        setMessage(null);

        if (first) {
            formRef.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();

            return;
        }

        setSending(true);

        const answer = await account[mode](fields.username, fields.password);

        setSending(false);

        if (!answer.ok) setMessage(errorKey(answer.code, mode));
    };

    const Icon = sending ? LoaderCircle : register ? UserPlus : LogIn;
    const idle = register ? "account.createMine" : "account.login";
    const limits = { min: PASSWORD_MIN, max: PASSWORD_MAX };
    const written = (error?: Message) => error && i18n.t(error.key, error.values);

    return (
        <form ref={formRef} noValidate onSubmit={submit} className="grid gap-4">
            <Field
                name="username"
                label={i18n.t("account.username")}
                autoComplete="username"
                hint={register ? i18n.t("account.usernameRule") : undefined}
                error={written(errors.username)}
            />
            <Field
                name="password"
                label={i18n.t("account.password")}
                autoComplete={register ? "new-password" : "current-password"}
                hint={register ? i18n.t("account.passwordRule", limits) : undefined}
                error={written(errors.password)}
            />
            {register ? (
                <Field
                    name="confirmation"
                    label={i18n.t("account.confirmation")}
                    autoComplete="new-password"
                    error={written(errors.confirmation)}
                />
            ) : null}
            <p
                role="alert"
                className="flex items-start gap-2 text-sm font-semibold text-destructive-text empty:hidden"
            >
                {message ? (
                    <>
                        <CircleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
                        <span>{i18n.t(message)}</span>
                    </>
                ) : null}
            </p>
            <Button
                type="submit"
                size="lg"
                aria-disabled={sending}
                className="max-[18rem]:text-sm max-[18rem]:has-[>svg]:px-1"
            >
                <Icon
                    aria-hidden="true"
                    className={sending ? "motion-safe:animate-spin" : undefined}
                />
                {i18n.t(sending ? "account.sending" : idle)}
            </Button>
        </form>
    );
}

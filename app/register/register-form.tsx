"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { Alert, Button, labelClass } from "@/app/components/ui";
import { AccountField } from "@/app/components/account-field";
import { registerUser, type AuthActionState } from "@/lib/auth-actions";

export function RegisterForm() {
  const [state, formAction, isPending] = useActionState<AuthActionState, FormData>(
    registerUser,
    null
  );

  return (
    <form action={formAction} className="space-y-4">
      {state?.error && (
        <Alert>{state.error}</Alert>
      )}

      <div>
        <label htmlFor="name" className={labelClass}>
          Full name
        </label>
        <AccountField
          id="name"
          name="name"
          type="text"
          autoComplete="name"
          defaultValue={state?.values?.name ?? ""}
          required
          placeholder="Jane Doe"
        />
      </div>

      <div>
        <label htmlFor="email" className={labelClass}>
          Email
        </label>
        <AccountField
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state?.values?.email ?? ""}
          required
          placeholder="you@example.com"
        />
      </div>

      <div>
        <label htmlFor="password" className={labelClass}>
          Password
        </label>
        <AccountField
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          maxLength={72}
          required
          aria-describedby="password-hint"
          placeholder="At least 8 characters"
        />
        <p id="password-hint" className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
          Use 8 to 72 characters. Try a long, memorable passphrase.
        </p>
      </div>

      <Button type="submit" variant="primary" className="w-full" disabled={isPending}>
        {isPending ? "Creating account..." : "Create account"}
        {isPending ? <LoaderCircle className="animate-spin" size={17} aria-hidden /> : <ArrowRight size={17} aria-hidden />}
      </Button>

      <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
        Already have an account?{" "}
        <Link
          href="/login"
          className="font-semibold text-[var(--ink)] underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </form>
  );
}

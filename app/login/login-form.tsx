"use client";

import { useActionState } from "react";
import Link from "next/link";
import { ArrowRight, LoaderCircle } from "lucide-react";
import { Alert, Button, labelClass } from "@/app/components/ui";
import { AccountField } from "@/app/components/account-field";
import { loginWithCredentials, type AuthActionState } from "@/lib/auth-actions";

type LoginFormProps = {
  callbackUrl: string;
  oauthError?: string;
};

export function LoginForm({ callbackUrl, oauthError }: LoginFormProps) {
  const [state, formAction, isPending] = useActionState<AuthActionState, FormData>(
    loginWithCredentials,
    null
  );

  const errorMessage =
    state?.error ??
    (oauthError === "OAuthAccountNotLinked"
      ? "An account already exists with the same email using a different sign-in method."
      : oauthError
        ? "Authentication failed. Please try again."
        : undefined);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="callbackUrl" value={callbackUrl} />

      {errorMessage && (
        <Alert>{errorMessage}</Alert>
      )}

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
        <div className="mb-1.5 flex items-baseline justify-between gap-3">
          <label htmlFor="password" className={labelClass}>
            Password
          </label>
          <Link href="/forgot-password" className="text-xs font-medium text-zinc-600 underline-offset-4 hover:text-zinc-900 hover:underline dark:text-zinc-400 dark:hover:text-zinc-100">
            Forgot password?
          </Link>
        </div>
        <AccountField
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          placeholder="••••••••"
        />
      </div>

      <Button type="submit" variant="primary" className="w-full" disabled={isPending}>
        {isPending ? "Signing in..." : "Sign in"}
        {isPending ? <LoaderCircle className="animate-spin" size={17} aria-hidden /> : <ArrowRight size={17} aria-hidden />}
      </Button>

      <p className="text-center text-sm text-zinc-600 dark:text-zinc-400">
        Don&apos;t have an account?{" "}
        <Link
          href="/register"
          className="font-semibold text-[var(--ink)] underline-offset-4 hover:underline"
        >
          Create one
        </Link>
      </p>
    </form>
  );
}

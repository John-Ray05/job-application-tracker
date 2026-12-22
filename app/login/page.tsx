import { Suspense } from "react";
import { AuthCard } from "@/app/components/auth-card";
import { enabledOAuthProviders } from "@/auth";
import { OAuthButtons } from "@/app/components/oauth-buttons";
import { sanitizeCallbackUrl } from "@/lib/safe-redirect";
import { LoginForm } from "./login-form";

const NOTICES: Record<string, string> = {
  "password-changed": "Your password was changed. Sign in with your new password.",
  "password-reset": "Your password was reset and every device was signed out. Sign in with your new password.",
};

type LoginPageProps = {
  searchParams: Promise<{ callbackUrl?: string; error?: string; notice?: string }>;
};

async function LoginContent({ searchParams }: LoginPageProps) {
  const params = await searchParams;
  const callbackUrl = sanitizeCallbackUrl(params.callbackUrl);
  const notice = params.notice && Object.hasOwn(NOTICES, params.notice) ? NOTICES[params.notice] : undefined;

  return (
    <div className="space-y-5">
      {notice && (
        <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
          {notice}
        </p>
      )}
      <LoginForm callbackUrl={callbackUrl} oauthError={params.error} />
      <OAuthButtons
        googleEnabled={enabledOAuthProviders.google}
        githubEnabled={enabledOAuthProviders.github}
        callbackUrl={callbackUrl}
      />
    </div>
  );
}

export default function LoginPage({ searchParams }: LoginPageProps) {
  return (
    <AuthCard title="Welcome back" description="Sign in to pick up your job search.">
      <Suspense fallback={<div className="h-72 animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-800" />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </AuthCard>
  );
}

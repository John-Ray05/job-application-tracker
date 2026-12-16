import { Suspense, type ReactNode } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { getAiConsent } from "@/lib/user-settings";
import { AiConsentControls, DeleteAccountForm, ResumeControls, SignOutEverywhereControl } from "./settings-controls";

function Section({ title, description, children, danger = false }: { title: string; description?: string; children: ReactNode; danger?: boolean }) {
  return (
    <section
      className={`rounded-2xl border bg-white p-6 shadow-sm dark:bg-zinc-900 ${danger ? "border-red-200 dark:border-red-900/60" : "border-zinc-200 dark:border-zinc-800"}`}
    >
      <h2 className={`text-lg font-semibold ${danger ? "text-red-700 dark:text-red-300" : "text-zinc-900 dark:text-zinc-100"}`}>{title}</h2>
      {description && <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{description}</p>}
      <div className="mt-4">{children}</div>
    </section>
  );
}

async function SettingsContent() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login?callbackUrl=/settings");
  const userId = session.user.id;

  const [user, consent] = await Promise.all([
    prisma.user.findUnique({
      where: { id: userId },
      select: { name: true, email: true, passwordHash: true, resumeFileName: true },
    }),
    getAiConsent(userId),
  ]);
  if (!user) redirect("/login");

  const grantedAt =
    consent.status === "granted"
      ? consent.at.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
      : null;

  return (
    <div className="mx-auto w-full max-w-3xl space-y-6 px-4 py-8 sm:px-6">
      <header className="border-b border-zinc-200 pb-6 dark:border-zinc-800">
        <Link href="/dashboard" className="text-xs font-medium uppercase tracking-wider text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300">
          ← Back to dashboard
        </Link>
        <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">Settings</h1>
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          {user.name ? `${user.name} · ` : ""}
          {user.email}
        </p>
      </header>

      <Section title="Resume" description="Used only to draft cover letters.">
        <ResumeControls fileName={user.resumeFileName} />
      </Section>

      <Section title="AI cover letters" description="Choose whether your resume and job descriptions may be sent to Google Gemini.">
        <AiConsentControls status={consent.status} grantedAt={grantedAt} />
      </Section>

      <Section title="Sessions">
        <SignOutEverywhereControl />
      </Section>

      <Section title="Your data" description="Download everything stored in your account as a JSON file.">
        <a
          href="/api/account/export"
          download
          className="inline-block rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-900 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
        >
          Download my data
        </a>
      </Section>

      <Section title="Delete account" danger>
        <DeleteAccountForm email={user.email} usesPassword={Boolean(user.passwordHash)} />
      </Section>
    </div>
  );
}

export default function SettingsPage() {
  return (
    <div className="flex-1 bg-zinc-50 dark:bg-zinc-950">
      <Suspense fallback={<div className="mx-auto max-w-3xl px-4 py-12 text-sm text-zinc-500">Loading settings...</div>}>
        <SettingsContent />
      </Suspense>
    </div>
  );
}

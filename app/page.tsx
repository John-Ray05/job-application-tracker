import { Suspense } from "react";
import Link from "next/link";
import { auth } from "@/auth";
import { logoutUser } from "@/lib/auth-actions";

async function HomeAuthActions() {
  const session = await auth();

  if (session?.user) {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/dashboard"
          className="rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          Open Dashboard
        </Link>
        <form action={logoutUser}>
          <button
            type="submit"
            className="rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-900 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
          >
            Sign out
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Link
        href="/login"
        className="rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-zinc-800 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
      >
        Sign in
      </Link>
      <Link
        href="/register"
        className="rounded-lg border border-zinc-300 bg-white px-5 py-2.5 text-sm font-medium text-zinc-900 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
      >
        Create account
      </Link>
    </div>
  );
}

async function DeletedNotice({ searchParams }: { searchParams: Promise<{ deleted?: string }> }) {
  const { deleted } = await searchParams;
  if (deleted !== "1") return null;
  return (
    <p role="status" className="mb-6 rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-sm text-emerald-800 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-300">
      Your account and all of its data have been deleted.
    </p>
  );
}

export default function Home({ searchParams }: PageProps<"/">) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center bg-zinc-50 px-6 py-16 font-sans dark:bg-zinc-950">
      <main className="w-full max-w-2xl rounded-2xl border border-zinc-200 bg-white p-10 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
        <Suspense fallback={null}>
          <DeletedNotice searchParams={searchParams} />
        </Suspense>
        <p className="text-xs font-semibold uppercase tracking-wider text-zinc-500">
          Next.js · Neon PostgreSQL · Prisma · Auth.js
        </p>
        <h1 className="mt-3 text-3xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
          Job Application Tracker
        </h1>
        <p className="mt-3 text-base text-zinc-600 dark:text-zinc-400">
          Keep every application, interview stage, and offer organized in one
          place.
        </p>

        <div className="mt-8">
          <Suspense
            fallback={
              <div className="h-10 w-48 animate-pulse rounded-lg bg-zinc-100 dark:bg-zinc-800" />
            }
          >
            <HomeAuthActions />
          </Suspense>
        </div>
      </main>
    </div>
  );
}

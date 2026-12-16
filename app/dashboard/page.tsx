import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { ApplicationStatus } from "@/app/generated/prisma/enums";
import { logoutUser } from "@/lib/auth-actions";
import { prisma } from "@/lib/prisma";
import { getAiConsent } from "@/lib/user-settings";
import { AddApplicationForm } from "./add-application-form";
import { ApplicationRow } from "./application-row";
import { ResumeImport } from "./resume-import";

async function DashboardContent() {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const userId = session.user.id;
  const [applications, resume, consent] = await Promise.all([
    prisma.jobApplication.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      select: {
        id: true, company: true, role: true, status: true, location: true, salary: true,
        jobUrl: true, notes: true, jobDescription: true, coverLetter: true, appliedAt: true,
      },
    }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { resumeFileName: true },
    }),
    getAiConsent(userId),
  ]);

  const stats = [
    { label: "Total", value: applications.length },
    {
      label: "Applied",
      value: applications.filter((a) => a.status === ApplicationStatus.APPLIED)
        .length,
    },
    {
      label: "Interviewing",
      value: applications.filter(
        (a) => a.status === ApplicationStatus.INTERVIEWING
      ).length,
    },
    {
      label: "Offers",
      value: applications.filter((a) => a.status === ApplicationStatus.OFFER)
        .length,
    },
  ];

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-200 pb-6 dark:border-zinc-800">
        <div>
          <Link
            href="/"
            className="text-xs font-medium uppercase tracking-wider text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-300"
          >
            Job Application Tracker
          </Link>
          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-100">
            Dashboard
          </h1>
          <p className="text-sm text-zinc-600 dark:text-zinc-400">
            Signed in as {session.user.name ?? session.user.email}
          </p>
        </div>

        <div className="flex items-center gap-2">
        <Link
          href="/settings"
          className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-900 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
        >
          Settings
        </Link>
        <form action={logoutUser}>
          <button
            type="submit"
            className="rounded-lg border border-zinc-300 bg-white px-4 py-2 text-sm font-medium text-zinc-900 transition hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-100 dark:hover:bg-zinc-800"
          >
            Sign out
          </button>
        </form>
        </div>
      </header>

      <section className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <p className="text-xs font-medium uppercase tracking-wider text-zinc-500">
              {stat.label}
            </p>
            <p className="mt-1 text-2xl font-semibold text-zinc-900 dark:text-zinc-100">
              {stat.value}
            </p>
          </div>
        ))}
      </section>

      <AddApplicationForm />

      <ResumeImport fileName={resume?.resumeFileName ?? null} />

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
          Your applications ({applications.length})
        </h2>

        {applications.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-zinc-300 bg-white p-10 text-center text-sm text-zinc-500 dark:border-zinc-700 dark:bg-zinc-900 dark:text-zinc-400">
            No job applications yet. Add your first application above!
          </div>
        ) : (
          <div className="space-y-3">
            {applications.map((application) => (
              <ApplicationRow
                key={application.id}
                aiConsent={consent.status}
                hasResume={Boolean(resume?.resumeFileName)}
                application={{
                  id: application.id,
                  company: application.company,
                  role: application.role,
                  status: application.status,
                  location: application.location,
                  salary: application.salary,
                  jobUrl: application.jobUrl,
                  notes: application.notes,
                  jobDescription: application.jobDescription,
                  coverLetter: application.coverLetter,
                  appliedAtLabel: application.appliedAt.toLocaleDateString(
                    "en-US",
                    { month: "short", day: "numeric", year: "numeric" }
                  ),
                }}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <div className="flex-1 bg-zinc-50 dark:bg-zinc-950">
      <Suspense
        fallback={
          <div className="mx-auto max-w-5xl px-4 py-12 text-sm text-zinc-500">
            Loading your dashboard...
          </div>
        }
      >
        <DashboardContent />
      </Suspense>
    </div>
  );
}

"use client";

import { useTransition } from "react";
import type { ApplicationStatus } from "@/app/generated/prisma/enums";
import {
  deleteJobApplication,
  updateJobApplicationStatus,
} from "@/lib/application-actions";
import {
  APPLICATION_STATUS_OPTIONS,
  getStatusMeta,
} from "@/lib/application-status";

type ApplicationRowProps = {
  application: {
    id: string;
    company: string;
    role: string;
    status: ApplicationStatus;
    location: string | null;
    salary: string | null;
    jobUrl: string | null;
    notes: string | null;
    appliedAtLabel: string;
  };
};

export function ApplicationRow({ application }: ApplicationRowProps) {
  const [isPending, startTransition] = useTransition();
  const statusMeta = getStatusMeta(application.status);

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-xs transition sm:flex-row sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-900">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">
            {application.role}
          </h3>
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusMeta.badgeClass}`}
          >
            {statusMeta.label}
          </span>
        </div>

        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          <span className="font-medium text-zinc-800 dark:text-zinc-200">
            {application.company}
          </span>
          {application.location ? ` · ${application.location}` : ""}
          {application.salary ? ` · ${application.salary}` : ""}
          {` · Added ${application.appliedAtLabel}`}
        </p>

        {application.notes && (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {application.notes}
          </p>
        )}

        {application.jobUrl && (
          <a
            href={application.jobUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-xs font-medium text-zinc-700 underline underline-offset-4 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100"
          >
            View job posting
          </a>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        <select
          aria-label={`Status for ${application.company} ${application.role}`}
          value={application.status}
          disabled={isPending}
          onChange={(event) => {
            const nextStatus = event.target.value as ApplicationStatus;
            startTransition(async () => {
              await updateJobApplicationStatus(application.id, nextStatus);
            });
          }}
          className="rounded-lg border border-zinc-300 bg-white px-2.5 py-1.5 text-xs font-medium text-zinc-900 outline-none focus:border-zinc-900 disabled:opacity-60 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
        >
          {APPLICATION_STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>

        <button
          type="button"
          disabled={isPending}
          onClick={() => {
            startTransition(async () => {
              await deleteJobApplication(application.id);
            });
          }}
          className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-red-900 dark:hover:bg-red-950/40 dark:hover:text-red-300"
        >
          Delete
        </button>
      </div>
    </div>
  );
}

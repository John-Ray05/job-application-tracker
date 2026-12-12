"use client";

import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import type { ApplicationStatus } from "@/app/generated/prisma/enums";
import {
  deleteJobApplication,
  updateJobApplicationStatus,
} from "@/lib/application-actions";
import {
  APPLICATION_STATUS_OPTIONS,
  getStatusMeta,
} from "@/lib/application-status";
import { draftCoverLetter, saveCoverLetterDraft, type CoverLetterActionState } from "@/lib/career-actions";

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
    jobDescription: string | null;
    coverLetter: string | null;
    appliedAtLabel: string;
  };
};

export function ApplicationRow({ application }: ApplicationRowProps) {
  const [isPending, startTransition] = useTransition();
  const [showDraft, setShowDraft] = useState(false);
  const [draftState, draftAction, drafting] = useActionState<CoverLetterActionState, FormData>(draftCoverLetter, null);
  const [jobDescription, setJobDescription] = useState(application.jobDescription ?? "");
  const [letter, setLetter] = useState(application.coverLetter ?? "");
  const [saveStatus, setSaveStatus] = useState<"saved" | "saving" | "error">("saved");
  const draftDirty = useRef(false);
  useEffect(() => { if (draftState?.letter) setLetter(draftState.letter); }, [draftState]);
  useEffect(() => {
    if (!draftDirty.current) return;
    setSaveStatus("saving");
    const timeout = setTimeout(() => {
      const data = new FormData();
      data.set("applicationId", application.id);
      data.set("jobDescription", jobDescription);
      data.set("coverLetter", letter);
      void saveCoverLetterDraft(data).then(() => setSaveStatus("saved")).catch(() => setSaveStatus("error"));
    }, 700);
    return () => clearTimeout(timeout);
  }, [application.id, jobDescription, letter]);
  const statusMeta = getStatusMeta(application.status);

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-xs transition sm:flex-row sm:flex-wrap sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-900">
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
        <button type="button" onClick={() => setShowDraft((show) => !show)} className="rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-xs font-medium text-violet-800 transition hover:bg-violet-100 dark:border-violet-900 dark:bg-violet-950/40 dark:text-violet-200 dark:hover:bg-violet-950/70">
          ✨ AI cover letter
        </button>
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

      {showDraft && (
        <div className="w-full border-t border-zinc-200 pt-4 dark:border-zinc-800 sm:basis-full">
          <form action={draftAction} className="space-y-3">
            <input type="hidden" name="applicationId" value={application.id} />
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400" htmlFor={`job-description-${application.id}`}>Job description</label>
            <textarea id={`job-description-${application.id}`} name="jobDescription" value={jobDescription} onChange={(event) => { draftDirty.current = true; setJobDescription(event.target.value); }} required minLength={100} maxLength={12000} rows={5} placeholder="Paste the job description here (at least 100 characters)..." className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100" />
            {draftState?.error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{draftState.error}</p>}
            <button disabled={drafting} className="rounded-lg bg-violet-700 px-4 py-2 text-sm font-medium text-white hover:bg-violet-600 disabled:opacity-60">{drafting ? "Drafting..." : "Draft cover letter"}</button>
          </form>
          {letter && <div className="mt-4 space-y-2">
            <div className="flex items-center justify-between gap-2"><label htmlFor={`letter-${application.id}`} className="text-xs font-medium text-zinc-600 dark:text-zinc-400">Draft · edit before sending</label><button type="button" onClick={() => void navigator.clipboard.writeText(letter)} className="text-xs font-medium text-zinc-700 underline underline-offset-4 dark:text-zinc-300">Copy draft</button></div>
            <textarea id={`letter-${application.id}`} value={letter} onChange={(event) => { draftDirty.current = true; setLetter(event.target.value); }} rows={12} className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm leading-6 text-zinc-900 outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100" />
          </div>}
          <p role="status" className={`mt-2 text-xs ${saveStatus === "error" ? "text-red-600 dark:text-red-300" : "text-zinc-500"}`}>{saveStatus === "saving" ? "Saving draft..." : saveStatus === "error" ? "Draft couldn't be saved. Check database setup." : "Draft saved"}</p>
          <p className="mt-2 text-xs text-zinc-500">Your resume and job description are sent to Gemini to generate this draft. Review it for accuracy.</p>
        </div>
      )}
    </div>
  );
}

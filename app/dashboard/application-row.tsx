"use client";

import { useActionState, useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import type { ApplicationStatus } from "@/app/generated/prisma/enums";
import { ConfirmDialog } from "@/app/components/confirm-dialog";
import { useToast } from "@/app/components/toast";
import { grantAiConsent } from "@/lib/account-actions";
import { deleteJobApplication, updateJobApplicationStatus } from "@/lib/application-actions";
import { APPLICATION_STATUS_OPTIONS, getStatusMeta } from "@/lib/application-status";
import { draftCoverLetter, saveCoverLetterDraft, type CoverLetterActionState } from "@/lib/career-actions";
import { COVER_LETTER_MAX, JOB_DESCRIPTION_MAX, JOB_DESCRIPTION_MIN } from "@/lib/limits";

export type AiConsentStatus = "granted" | "none" | "unavailable";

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
  aiConsent: AiConsentStatus;
  hasResume: boolean;
};

export function ApplicationRow({ application, aiConsent, hasResume }: ApplicationRowProps) {
  const showToast = useToast();
  const [isPending, startTransition] = useTransition();
  const [optimisticStatus, setOptimisticStatus] = useOptimistic(application.status);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [showDraft, setShowDraft] = useState(false);
  const statusMeta = getStatusMeta(optimisticStatus);
  const title = `${application.role} at ${application.company}`;

  function changeStatus(next: ApplicationStatus) {
    startTransition(async () => {
      setOptimisticStatus(next);
      const result = await updateJobApplicationStatus(application.id, next);
      if (result.ok) {
        showToast(`Status updated to ${getStatusMeta(next).label}.`, "success");
      } else {
        // The optimistic value reverts automatically when the transition ends.
        showToast(result.error, "error");
      }
    });
  }

  function confirmAndDelete() {
    startTransition(async () => {
      const result = await deleteJobApplication(application.id);
      setConfirmDelete(false);
      showToast(result.ok ? `Deleted ${title}.` : result.error, result.ok ? "success" : "error");
    });
  }

  return (
    <div className="flex flex-col gap-3 rounded-xl border border-zinc-200 bg-white p-4 shadow-xs transition sm:flex-row sm:flex-wrap sm:items-center sm:justify-between dark:border-zinc-800 dark:bg-zinc-900">
      <div className="min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <h3 className="font-semibold text-zinc-900 dark:text-zinc-100">{application.role}</h3>
          <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${statusMeta.badgeClass}`}>
            {statusMeta.label}
          </span>
        </div>

        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          <span className="font-medium text-zinc-800 dark:text-zinc-200">{application.company}</span>
          {application.location ? ` · ${application.location}` : ""}
          {application.salary ? ` · ${application.salary}` : ""}
          {` · Added ${application.appliedAtLabel}`}
        </p>

        {application.notes && (
          <p className="whitespace-pre-line text-sm text-zinc-500 dark:text-zinc-400">{application.notes}</p>
        )}

        {application.jobUrl && (
          <a
            href={application.jobUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-xs font-medium text-zinc-700 underline underline-offset-4 hover:text-zinc-900 dark:text-zinc-300 dark:hover:text-zinc-100"
          >
            View job posting<span className="sr-only"> (opens in a new tab)</span>
          </a>
        )}
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <button
          type="button"
          aria-expanded={showDraft}
          onClick={() => setShowDraft((show) => !show)}
          className="rounded-lg border border-violet-200 bg-violet-50 px-2.5 py-1.5 text-xs font-medium text-violet-800 transition hover:bg-violet-100 dark:border-violet-900 dark:bg-violet-950/40 dark:text-violet-200 dark:hover:bg-violet-950/70"
        >
          ✨ AI cover letter
        </button>
        <select
          aria-label={`Status for ${title}`}
          value={optimisticStatus}
          disabled={isPending}
          onChange={(event) => changeStatus(event.target.value as ApplicationStatus)}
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
          onClick={() => setConfirmDelete(true)}
          aria-label={`Delete ${title}`}
          className="rounded-lg border border-zinc-200 px-2.5 py-1.5 text-xs font-medium text-zinc-600 transition hover:border-red-300 hover:bg-red-50 hover:text-red-700 disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-400 dark:hover:border-red-900 dark:hover:bg-red-950/40 dark:hover:text-red-300"
        >
          Delete
        </button>
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this application?"
        confirmLabel="Delete application"
        pendingLabel="Deleting..."
        pending={isPending}
        onConfirm={confirmAndDelete}
        onCancel={() => setConfirmDelete(false)}
      >
        <p>
          <strong className="text-zinc-900 dark:text-zinc-100">{title}</strong> will be permanently deleted, including its
          notes, job description, and cover letter draft. This can&apos;t be undone.
        </p>
      </ConfirmDialog>

      {showDraft && (
        <CoverLetterPanel application={application} initialConsent={aiConsent} hasResume={hasResume} />
      )}
    </div>
  );
}

type SaveState = { kind: "idle" } | { kind: "saving" } | { kind: "saved" } | { kind: "error"; message: string };

function CoverLetterPanel({
  application,
  initialConsent,
  hasResume,
}: {
  application: ApplicationRowProps["application"];
  initialConsent: AiConsentStatus;
  hasResume: boolean;
}) {
  const showToast = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  const [consent, setConsent] = useState(initialConsent);
  const [grantingConsent, startConsent] = useTransition();
  const [jobDescription, setJobDescription] = useState(application.jobDescription ?? "");
  const [letter, setLetter] = useState(application.coverLetter ?? "");
  const [saveState, setSaveState] = useState<SaveState>({ kind: "idle" });
  const [confirmOverwrite, setConfirmOverwrite] = useState(false);
  const dirty = useRef(false);
  const letterEditedByUser = useRef(false);
  const overwriteConfirmed = useRef(false);

  // A new AI draft replaces the letter (the server already saved it).
  const [draftState, draftAction, drafting] = useActionState<CoverLetterActionState, FormData>(async (previous, formData) => {
    const result = await draftCoverLetter(previous, formData);
    if (result?.needsConsent) setConsent("none");
    if (result?.letter) {
      setLetter(result.letter);
      letterEditedByUser.current = false;
      dirty.current = false;
      if (result.error) {
        setSaveState({ kind: "error", message: result.error });
      } else {
        setSaveState({ kind: "saved" });
        showToast("Cover letter drafted.", "success");
      }
    }
    return result;
  }, null);

  // Debounced autosave of manual edits. Reports the real outcome, including validation failures.
  useEffect(() => {
    if (!dirty.current) return;
    setSaveState({ kind: "saving" });
    const timeout = setTimeout(() => {
      const data = new FormData();
      data.set("applicationId", application.id);
      data.set("jobDescription", jobDescription);
      data.set("coverLetter", letter);
      saveCoverLetterDraft(data)
        .then((result) => setSaveState(result.ok ? { kind: "saved" } : { kind: "error", message: result.error }))
        .catch(() => setSaveState({ kind: "error", message: "Couldn't reach the server. Your changes aren't saved yet." }));
    }, 700);
    return () => clearTimeout(timeout);
  }, [application.id, jobDescription, letter]);

  // Warn before leaving while edits are unsaved.
  useEffect(() => {
    if (saveState.kind !== "saving" && saveState.kind !== "error") return;
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [saveState.kind]);

  async function copyLetter() {
    try {
      await navigator.clipboard.writeText(letter);
      showToast("Cover letter copied to clipboard.", "success");
    } catch {
      showToast("Couldn't copy automatically. Select the text and copy it manually.", "error");
    }
  }

  function allowAi() {
    startConsent(async () => {
      const result = await grantAiConsent();
      if (result.ok) setConsent("granted");
      else showToast(result.error, "error");
    });
  }

  const jdLength = jobDescription.trim().length;

  return (
    <div className="w-full border-t border-zinc-200 pt-4 dark:border-zinc-800 sm:basis-full">
      {consent === "unavailable" ? (
        <p role="status" className="text-sm text-zinc-600 dark:text-zinc-400">
          AI drafting is temporarily unavailable. Please try again later.
        </p>
      ) : consent === "none" ? (
        <div className="rounded-lg border border-violet-200 bg-violet-50 p-4 text-sm text-violet-950 dark:border-violet-900 dark:bg-violet-950/40 dark:text-violet-100">
          <p className="font-medium">Allow AI drafting?</p>
          <p className="mt-1">
            To draft a cover letter, your resume text and the job description you paste are sent to Google&apos;s Gemini API.
            You can turn this off at any time in Settings.
          </p>
          <button
            type="button"
            onClick={allowAi}
            disabled={grantingConsent}
            className="mt-3 rounded-lg bg-violet-700 px-4 py-2 text-sm font-medium text-white hover:bg-violet-600 disabled:opacity-60"
          >
            {grantingConsent ? "Saving..." : "Allow and continue"}
          </button>
        </div>
      ) : (
        <form
          ref={formRef}
          action={draftAction}
          onSubmit={(event) => {
            if (letter && letterEditedByUser.current && !overwriteConfirmed.current) {
              event.preventDefault();
              setConfirmOverwrite(true);
            }
            overwriteConfirmed.current = false;
          }}
          className="space-y-3"
        >
          {!hasResume && (
            <p className="text-sm text-amber-800 dark:text-amber-300">Import your resume above before drafting a letter.</p>
          )}
          <input type="hidden" name="applicationId" value={application.id} />
          <div className="flex items-baseline justify-between gap-2">
            <label className="block text-xs font-medium text-zinc-600 dark:text-zinc-400" htmlFor={`job-description-${application.id}`}>
              Job description
            </label>
            <span className="text-xs text-zinc-500 dark:text-zinc-400">
              {jdLength < JOB_DESCRIPTION_MIN
                ? `${jdLength} / ${JOB_DESCRIPTION_MIN} characters minimum`
                : `${jobDescription.length.toLocaleString("en-US")} / ${JOB_DESCRIPTION_MAX.toLocaleString("en-US")}`}
            </span>
          </div>
          <textarea
            id={`job-description-${application.id}`}
            name="jobDescription"
            value={jobDescription}
            onChange={(event) => {
              dirty.current = true;
              setJobDescription(event.target.value);
            }}
            required
            minLength={JOB_DESCRIPTION_MIN}
            maxLength={JOB_DESCRIPTION_MAX}
            rows={5}
            placeholder={`Paste the job description here (at least ${JOB_DESCRIPTION_MIN} characters)...`}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
          {draftState?.error && !draftState.letter && (
            <p role="alert" className="text-sm text-red-700 dark:text-red-300">
              {draftState.error}
            </p>
          )}
          <button
            disabled={drafting || jdLength < JOB_DESCRIPTION_MIN || !hasResume}
            className="rounded-lg bg-violet-700 px-4 py-2 text-sm font-medium text-white hover:bg-violet-600 disabled:opacity-60"
          >
            {drafting ? "Drafting... (up to 30 seconds)" : letter ? "Redraft cover letter" : "Draft cover letter"}
          </button>
        </form>
      )}

      {letter && (
        <div className="mt-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label htmlFor={`letter-${application.id}`} className="text-xs font-medium text-zinc-600 dark:text-zinc-400">
              Draft · edit before sending
            </label>
            <button type="button" onClick={copyLetter} className="text-xs font-medium text-zinc-700 underline underline-offset-4 dark:text-zinc-300">
              Copy draft
            </button>
          </div>
          <textarea
            id={`letter-${application.id}`}
            value={letter}
            maxLength={COVER_LETTER_MAX}
            onChange={(event) => {
              dirty.current = true;
              letterEditedByUser.current = true;
              setLetter(event.target.value);
            }}
            rows={12}
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm leading-6 text-zinc-900 outline-none focus:border-violet-500 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
          <p className="text-right text-xs text-zinc-500 dark:text-zinc-400">
            {letter.length.toLocaleString("en-US")} / {COVER_LETTER_MAX.toLocaleString("en-US")}
          </p>
        </div>
      )}

      <p
        role="status"
        className={`mt-2 min-h-4 text-xs ${saveState.kind === "error" ? "text-red-700 dark:text-red-300" : "text-zinc-500 dark:text-zinc-400"}`}
      >
        {saveState.kind === "saving" && "Saving..."}
        {saveState.kind === "saved" && "All changes saved"}
        {saveState.kind === "error" && `Not saved: ${saveState.message}`}
      </p>
      {consent === "granted" && (
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Your resume and job description are sent to Google Gemini to generate this draft. Review it for accuracy.
        </p>
      )}

      <ConfirmDialog
        open={confirmOverwrite}
        title="Replace your edited letter?"
        confirmLabel="Replace with new draft"
        onConfirm={() => {
          setConfirmOverwrite(false);
          overwriteConfirmed.current = true;
          formRef.current?.requestSubmit();
        }}
        onCancel={() => setConfirmOverwrite(false)}
      >
        <p>You&apos;ve edited this letter. A new AI draft will replace your edits. Copy them first if you want to keep them.</p>
      </ConfirmDialog>
    </div>
  );
}

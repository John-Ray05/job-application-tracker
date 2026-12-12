"use client";

import { useActionState, useEffect, useRef } from "react";
import { importResume, type ResumeActionState } from "@/lib/career-actions";

export function ResumeImport({ fileName }: { fileName: string | null }) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, action, pending] = useActionState<ResumeActionState, FormData>(importResume, null);
  useEffect(() => { if (state?.success) ref.current?.reset(); }, [state]);

  return (
    <section className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Your resume</h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">Import a resume to use it when drafting tailored cover letters.</p>
        </div>
        {fileName && <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-800 dark:bg-emerald-950/50 dark:text-emerald-300">Imported: {fileName}</span>}
      </div>
      {state?.error && <p role="alert" className="mt-3 text-sm text-red-700 dark:text-red-300">{state.error}</p>}
      {state?.success && <p role="status" className="mt-3 text-sm text-emerald-700 dark:text-emerald-300">{state.success}</p>}
      <form ref={ref} action={action} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <input name="resume" type="file" accept=".pdf,.docx,.txt,.md,.markdown,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,text/markdown" required className="block w-full text-sm text-zinc-600 file:mr-3 file:rounded-lg file:border-0 file:bg-zinc-100 file:px-3 file:py-2 file:text-sm file:font-medium file:text-zinc-800 dark:text-zinc-400 dark:file:bg-zinc-800 dark:file:text-zinc-100" />
        <button disabled={pending} className="shrink-0 rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-800 hover:bg-zinc-50 disabled:opacity-60 dark:border-zinc-700 dark:text-zinc-100 dark:hover:bg-zinc-800">{pending ? "Importing..." : fileName ? "Replace resume" : "Import resume"}</button>
      </form>
      <p className="mt-2 text-xs text-zinc-500">PDF, DOCX, TXT, or Markdown · up to 5 MB. Resume text is stored in your account.</p>
    </section>
  );
}

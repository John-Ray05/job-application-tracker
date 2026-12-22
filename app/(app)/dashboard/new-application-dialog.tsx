"use client";

import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { FileUp, Plus, X } from "lucide-react";
import Link from "next/link";
import type { ApplicationStatus } from "@/app/generated/prisma/enums";
import { ApplicationForm } from "@/app/components/application-form";
import { useToast } from "@/app/components/toast";
import { Button } from "@/app/components/ui";

const NewJob = createContext<((status: ApplicationStatus) => void) | null>(null);

export function useNewJob() {
  const open = useContext(NewJob);
  if (!open) throw new Error("NewJob requires NewApplicationDialog");
  return open;
}

export function NewApplicationButton({ label = "New application" }: { label?: string }) {
  const open = useNewJob();
  return (
    <Button variant="primary" onClick={() => open("APPLIED")} aria-keyshortcuts="n">
      <Plus size={18} aria-hidden /> {label}
    </Button>
  );
}

export function NewApplicationDialog({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [status, open] = useState<ApplicationStatus | null>(null);
  const showToast = useToast();

  useEffect(() => {
    if (!status) return;
    ref.current?.showModal();
    ref.current?.querySelector<HTMLInputElement>("[name=company]")?.focus();
  }, [status]);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "n" || event.metaKey || event.ctrlKey || event.altKey) return;
      if ((event.target as HTMLElement).closest("input, textarea, select, [contenteditable=true], dialog")) return;
      event.preventDefault();
      open("APPLIED");
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <NewJob.Provider value={open}>
      {children}
      <dialog
        ref={ref}
        aria-labelledby="new-application-title"
        onClose={() => open(null)}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[min(40rem,calc(100%-2rem))] overflow-y-auto rounded-3xl border border-zinc-200 bg-white p-0 text-zinc-900 shadow-xl backdrop:bg-zinc-950/50 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-100"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-zinc-200 bg-white px-5 py-4 sm:px-6 dark:border-zinc-800 dark:bg-zinc-900">
          <h2 id="new-application-title" className="section-heading">New application</h2>
          <Button variant="ghost" size="sm" onClick={() => ref.current?.close()} aria-label="Close"><X size={18} /></Button>
        </div>
        <div className="px-5 py-5 sm:px-6">
          {status && (
            <ApplicationForm
              mode="create"
              initialValues={{ status }}
              secondaryActions={<Button variant="ghost" onClick={() => ref.current?.close()}>Cancel</Button>}
              onSuccess={(state) => {
                ref.current?.close();
                showToast("Application added.", "success");
                if (state.id) setTimeout(() => document.getElementById(`app-${state.id}`)?.focus(), 300);
              }}
            />
          )}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500 dark:text-zinc-400">
            <span className="hidden sm:inline">Press <kbd className="rounded border border-zinc-300 px-1 dark:border-zinc-700">N</kbd> to add a job</span>
            <Link href="/settings#resume" className="inline-flex items-center gap-1.5 hover:underline" onClick={() => ref.current?.close()}>
              <FileUp size={14} aria-hidden /> Import a resume for cover letters
            </Link>
          </div>
        </div>
      </dialog>
    </NewJob.Provider>
  );
}

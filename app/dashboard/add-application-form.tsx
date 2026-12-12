"use client";

import { useActionState, useEffect, useRef } from "react";
import {
  createJobApplication,
  type ApplicationActionState,
} from "@/lib/application-actions";
import { APPLICATION_STATUS_OPTIONS } from "@/lib/application-status";

export function AddApplicationForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [state, formAction, isPending] = useActionState<
    ApplicationActionState,
    FormData
  >(createJobApplication, null);

  useEffect(() => {
    if (state?.success) {
      formRef.current?.reset();
    }
  }, [state]);

  return (
    <form
      ref={formRef}
      action={formAction}
      className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">
        Add job application
      </h2>

      {state?.error && (
        <div className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
          {state.error}
        </div>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <label
            htmlFor="company"
            className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
          >
            Company *
          </label>
          <input
            id="company"
            name="company"
            type="text"
            required
            placeholder="Acme Corp"
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>

        <div>
          <label
            htmlFor="role"
            className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
          >
            Role *
          </label>
          <input
            id="role"
            name="role"
            type="text"
            required
            placeholder="Full Stack Engineer"
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>

        <div>
          <label
            htmlFor="status"
            className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
          >
            Status
          </label>
          <select
            id="status"
            name="status"
            defaultValue="APPLIED"
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          >
            {APPLICATION_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="location"
            className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
          >
            Location
          </label>
          <input
            id="location"
            name="location"
            type="text"
            placeholder="Remote / New York, NY"
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>

        <div>
          <label
            htmlFor="salary"
            className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
          >
            Salary range
          </label>
          <input
            id="salary"
            name="salary"
            type="text"
            placeholder="$120k - $150k"
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>

        <div>
          <label
            htmlFor="jobUrl"
            className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
          >
            Job posting URL
          </label>
          <input
            id="jobUrl"
            name="jobUrl"
            type="url"
            placeholder="https://company.com/careers/..."
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>
      </div>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label
            htmlFor="notes"
            className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400"
          >
            Notes
          </label>
          <input
            id="notes"
            name="notes"
            type="text"
            placeholder="Referral, recruiter contact, or interview notes"
            className="w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus:border-zinc-900 dark:border-zinc-700 dark:bg-zinc-950 dark:text-zinc-100"
          />
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="rounded-lg bg-zinc-900 px-5 py-2 text-sm font-medium text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-900 dark:hover:bg-zinc-200"
        >
          {isPending ? "Saving..." : "Add application"}
        </button>
      </div>
    </form>
  );
}

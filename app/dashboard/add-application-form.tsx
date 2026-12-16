"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import {
  createJobApplication,
  type ApplicationActionState,
  type ApplicationField,
} from "@/lib/application-actions";
import { APPLICATION_STATUS_OPTIONS } from "@/lib/application-status";
import { NOTES_MAX } from "@/lib/limits";
import { useToast } from "@/app/components/toast";

const inputClass =
  "w-full rounded-lg border bg-white px-3 py-2 text-sm text-zinc-900 outline-none focus-visible:ring-2 focus-visible:ring-zinc-900/20 dark:bg-zinc-950 dark:text-zinc-100 dark:focus-visible:ring-zinc-100/20";
const okBorder = "border-zinc-300 focus:border-zinc-900 dark:border-zinc-700 dark:focus:border-zinc-300";
const errorBorder = "border-red-500 focus:border-red-600 dark:border-red-500";

type FieldProps = {
  name: ApplicationField;
  label: string;
  required?: boolean;
  state: ApplicationActionState;
  children: (props: {
    id: string;
    name: string;
    defaultValue: string;
    className: string;
    "aria-invalid": boolean;
    "aria-describedby"?: string;
    "aria-required"?: boolean;
  }) => React.ReactNode;
};

function Field({ name, label, required, state, children }: FieldProps) {
  const error = state?.fieldErrors?.[name];
  const errorId = `${name}-error`;
  return (
    <div>
      <label htmlFor={name} className="mb-1 block text-xs font-medium text-zinc-600 dark:text-zinc-400">
        {label}
        {required && (
          <>
            <span aria-hidden="true"> *</span>
            <span className="sr-only"> (required)</span>
          </>
        )}
      </label>
      {children({
        id: name,
        name,
        defaultValue: state?.values?.[name] ?? "",
        className: `${inputClass} ${error ? errorBorder : okBorder}`,
        "aria-invalid": Boolean(error),
        "aria-describedby": error ? errorId : undefined,
        "aria-required": required || undefined,
      })}
      {error && (
        <p id={errorId} className="mt-1 text-xs text-red-700 dark:text-red-300">
          {error}
        </p>
      )}
    </div>
  );
}

export function AddApplicationForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const showToast = useToast();
  const [notesLength, setNotesLength] = useState(0);
  const [state, formAction, isPending] = useActionState<ApplicationActionState, FormData>(async (previous, formData) => {
    const result = await createJobApplication(previous, formData);
    setNotesLength(result?.success ? 0 : (result?.values?.notes?.length ?? 0));
    return result;
  }, null);

  useEffect(() => {
    if (state?.success) {
      formRef.current?.reset();
      showToast("Application added.", "success");
      formRef.current?.querySelector<HTMLInputElement>("#company")?.focus();
    } else if (state?.fieldErrors) {
      // Move focus to the first field that needs fixing.
      const first = Object.keys(state.fieldErrors)[0];
      if (first) formRef.current?.querySelector<HTMLElement>(`#${first}`)?.focus();
    } else if (state?.error) {
      showToast(state.error, "error");
    }
  }, [state, showToast]);

  return (
    <form
      ref={formRef}
      action={formAction}
      noValidate
      className="rounded-2xl border border-zinc-200 bg-white p-6 shadow-sm dark:border-zinc-800 dark:bg-zinc-900"
    >
      <h2 className="text-lg font-semibold text-zinc-900 dark:text-zinc-100">Add job application</h2>

      {state?.fieldErrors && (
        <div role="alert" className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/50 dark:text-red-300">
          {state.error}
        </div>
      )}

      <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Field name="company" label="Company" required state={state}>
          {(props) => <input {...props} type="text" maxLength={120} placeholder="Acme Corp" />}
        </Field>
        <Field name="role" label="Role" required state={state}>
          {(props) => <input {...props} type="text" maxLength={120} placeholder="Full Stack Engineer" />}
        </Field>
        <Field name="status" label="Status" state={state}>
          {({ defaultValue, ...props }) => (
            <select {...props} defaultValue={defaultValue || "APPLIED"}>
              {APPLICATION_STATUS_OPTIONS.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field name="location" label="Location" state={state}>
          {(props) => <input {...props} type="text" maxLength={120} placeholder="Remote / New York, NY" />}
        </Field>
        <Field name="salary" label="Salary range" state={state}>
          {(props) => <input {...props} type="text" maxLength={80} placeholder="$120k - $150k" />}
        </Field>
        <Field name="jobUrl" label="Job posting URL" state={state}>
          {(props) => <input {...props} type="url" inputMode="url" placeholder="https://company.com/careers/..." />}
        </Field>
      </div>

      <div className="mt-4">
        <Field name="notes" label="Notes" state={state}>
          {(props) => (
            <textarea
              {...props}
              rows={3}
              maxLength={NOTES_MAX}
              onChange={(event) => setNotesLength(event.target.value.length)}
              placeholder="Referral, recruiter contact, or interview notes"
            />
          )}
        </Field>
        <p className="mt-1 text-right text-xs text-zinc-500 dark:text-zinc-400" aria-live="polite">
          {notesLength.toLocaleString("en-US")} / {NOTES_MAX.toLocaleString("en-US")}
        </p>
      </div>

      <div className="mt-2 flex justify-end">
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

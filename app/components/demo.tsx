"use client";

import { useEffect, useRef, useState } from "react";
import { Ellipsis, MapPin, Plus, RotateCcw, X } from "lucide-react";
import { Board, CompanyMark, ViewToggle, type Layout } from "./board";
import { Button, inputClass, labelClass } from "./ui";
import { APPLICATION_STATUS_OPTIONS, getStatusMeta } from "@/lib/application-status";
import type { ApplicationStatus } from "@/app/generated/prisma/enums";

type Job = { id: string; company: string; role: string; location: string; status: ApplicationStatus };

const samples: Job[] = [
  { id: "1", company: "Notion", role: "Product Designer", location: "San Francisco, CA", status: "SAVED" },
  { id: "2", company: "Google", role: "UX Designer", location: "New York, NY", status: "APPLIED" },
  { id: "3", company: "Linear", role: "Design Engineer", location: "Remote", status: "INTERVIEWING" },
  { id: "4", company: "Spotify", role: "Senior Designer", location: "London, UK", status: "OFFER" },
  { id: "5", company: "Airbnb", role: "Experience Designer", location: "Remote", status: "SAVED" },
  { id: "6", company: "Stripe", role: "Frontend Engineer", location: "Seattle, WA", status: "APPLIED" },
  { id: "7", company: "Dropbox", role: "Product Designer", location: "Remote", status: "INTERVIEWING" },
  { id: "8", company: "GitHub", role: "UI Engineer", location: "Remote", status: "APPLIED" },
];

export function Demo() {
  const [jobs, setJobs] = useState(samples);
  const [layout, setLayout] = useState<Layout>("board");
  const [editing, setEditing] = useState<Job | null>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const nextId = useRef(samples.length);

  useEffect(() => {
    if (!editing) return;
    dialog.current?.showModal();
    dialog.current?.querySelector<HTMLInputElement>("input")?.focus();
  }, [editing]);

  function create(status: ApplicationStatus) {
    setEditing({ id: "", company: "", role: "", location: "", status });
  }

  function save(job: Job) {
    if (job.id) setJobs(current => current.map(item => item.id === job.id ? job : item));
    else setJobs([{ ...job, id: String(++nextId.current) }, ...jobs]);
  }

  function renderItem(job: Job) {
    return (
      <button type="button" className="demo-job" onClick={() => setEditing(job)}
        aria-label={`Edit ${job.role} at ${job.company}`}>
        <CompanyMark company={job.company} />
        <span className="demo-company truncate">{job.company}</span>
        <strong className="demo-role truncate">{job.role}</strong>
        <span className="demo-location"><MapPin aria-hidden size={14} /><span className="truncate">{job.location || "Unspecified"}</span></span>
        {layout === "list" && <span className={`demo-status ${getStatusMeta(job.status).badgeClass}`}>{getStatusMeta(job.status).label}</span>}
        <Ellipsis size={18} aria-hidden className="demo-more" />
      </button>
    );
  }

  return (
    <section id="demo" aria-labelledby="demo-heading" tabIndex={-1} className="preview">
      <div className="preview-inner">
        <header className="preview-head">
          <h2 id="demo-heading">Applications</h2>
          <ViewToggle value={layout} onChange={setLayout} />
          <Button variant="primary" onClick={() => create("APPLIED")} aria-label="New demo application">
            <Plus size={17} aria-hidden /><span>New application</span>
          </Button>
        </header>
        {layout === "board" ? (
          <Board items={jobs} onAdd={create} onMove={(job, status) => save({ ...job, status })} renderItem={renderItem} />
        ) : (
          <ul className="demo-list reveal">
            {jobs.map(job => <li key={job.id}>{renderItem(job)}</li>)}
          </ul>
        )}
        <div className="demo-note">
          <p>Live demo · Changes stay on this page.</p>
          {jobs !== samples && (
            <button type="button" onClick={() => setJobs(samples)}><RotateCcw size={13} aria-hidden /> Reset</button>
          )}
        </div>
      </div>
      <dialog ref={dialog} className="demo-dialog" aria-labelledby="demo-title" onClose={() => setEditing(null)}>
        {editing && (
          <form className="space-y-4" onSubmit={event => {
            event.preventDefault();
            const data = new FormData(event.currentTarget);
            save({
              id: editing.id, company: String(data.get("company")).trim(), role: String(data.get("role")).trim(),
              location: String(data.get("location")).trim(), status: data.get("status") as ApplicationStatus,
            });
            dialog.current?.close();
          }}>
            <div className="flex items-center justify-between">
              <h2 className="section-heading" id="demo-title">{editing.id ? "Edit application" : "New application"}</h2>
              <Button variant="ghost" size="sm" aria-label="Close" onClick={() => dialog.current?.close()}><X size={18} /></Button>
            </div>
            <p className="text-sm text-zinc-600 dark:text-zinc-400">This demo resets when you reload the page.</p>
            {(["company", "role", "location"] as const).map(field => (
              <label className="block" key={field}>
                <span className={labelClass + " capitalize"}>{field}</span>
                <input className={inputClass()} name={field} defaultValue={editing[field]} maxLength={120}
                  required={field !== "location"} pattern=".*\S.*" />
              </label>
            ))}
            <label className="block">
              <span className={labelClass}>Status</span>
              <select name="status" className={inputClass()} defaultValue={editing.status}>
                {APPLICATION_STATUS_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <Button variant="primary" type="submit" className="w-full">{editing.id ? "Save changes" : "Add application"}</Button>
          </form>
        )}
      </dialog>
    </section>
  );
}

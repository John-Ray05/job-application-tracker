"use client";

import { useEffect, useOptimistic, useRef, useState, useTransition } from "react";
import { Archive, ArchiveRestore, ArrowUpRight, CalendarDays, Ellipsis, FolderOpen, MapPin, RotateCcw, Trash2, type LucideIcon } from "lucide-react";
import { CompanyMark } from "@/app/components/board";
import Link from "next/link";
import type { ApplicationStatus } from "@/app/generated/prisma/enums";
import { ConfirmDialog } from "@/app/components/confirm-dialog";
import { LocalDate } from "@/app/components/local-date";
import { useToast } from "@/app/components/toast";
import { Button } from "@/app/components/ui";
import {
  archiveApplication,
  deletePermanently,
  moveToTrash,
  restoreFromTrash,
  unarchiveApplication,
  updateJobApplicationStatus,
  type MutationResult,
} from "@/lib/application-actions";
import { APPLICATION_STATUS_OPTIONS, getStatusMeta } from "@/lib/application-status";
import type { ListView } from "@/lib/schemas";

export type ListItem = {
  id: string;
  company: string;
  role: string;
  status: ApplicationStatus;
  location: string | null;
  salary: string | null;
  jobUrl: string | null;
  appliedAt: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

export function ApplicationListItem({ item, view, compact = false }: { item: ListItem; view: ListView; compact?: boolean }) {
  const showToast = useToast();
  const [isPending, startTransition] = useTransition();
  const [status, setOptimisticStatus] = useOptimistic(item.status);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const meta = getStatusMeta(status);
  const title = `${item.role} at ${item.company}`;

  function run(action: () => Promise<MutationResult>, success: string, undo?: () => Promise<MutationResult>) {
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        showToast(result.error, "error");
        return;
      }
      showToast(
        success,
        "success",
        undo
          ? {
              label: "Undo",
              onClick: () =>
                startTransition(async () => {
                  const undone = await undo();
                  if (!undone.ok) showToast(undone.error, "error");
                }),
            }
          : undefined
      );
    });
  }

  function changeStatus(next: ApplicationStatus) {
    startTransition(async () => {
      setOptimisticStatus(next);
      const result = await updateJobApplicationStatus(item.id, next);
      if (result.ok) showToast(`Status updated to ${getStatusMeta(next).label}.`, "success");
      else showToast(result.error, "error");
    });
  }

  return (
    <div className={compact ? "application-tile" : "application-row"} aria-busy={isPending}>
      <div className="application-main">
        <CompanyMark company={item.company} />
        <div className="min-w-0">
          <h3 className="truncate text-[15px] font-bold tracking-tight" title={item.role}>
            {view === "trash" ? item.role : (
              <Link id={`app-${item.id}`} href={`/applications/${item.id}`} draggable={false} className="hover:text-[var(--ink)] hover:underline hover:underline-offset-4">
                {item.role}
              </Link>
            )}
          </h3>
          <p className="truncate text-sm text-zinc-600 dark:text-zinc-400" title={item.company}>{item.company}</p>
        </div>
      </div>
      <div className="application-meta">
        {(item.location || item.salary) && (
          <p className="flex items-center gap-1.5">
            {item.location && <MapPin size={14} aria-hidden />}
            <span className="truncate" title={[item.location, item.salary].filter(Boolean).join(" · ")}>{[item.location, item.salary].filter(Boolean).join(" · ")}</span>
          </p>
        )}
        <p className="flex flex-wrap items-center gap-x-1.5">
          <CalendarDays size={14} aria-hidden />
          {view === "trash" && item.deletedAt ? (
            <span>Deleted <LocalDate iso={item.deletedAt} relative /> · kept for 30 days</span>
          ) : item.appliedAt ? (
            <span>Applied <LocalDate iso={item.appliedAt} dateOnly /></span>
          ) : (
            <span>Saved <LocalDate iso={item.createdAt} relative /></span>
          )}
          {view !== "trash" && !compact && <span>· Updated <LocalDate iso={item.updatedAt} relative /></span>}
        </p>
      </div>
      <div className="application-tools">
          {view === "trash" ? (
            <>
              <Button size="sm" disabled={isPending} onClick={() => run(() => restoreFromTrash(item.id), `Restored ${title}.`)}>
                <RotateCcw size={14} aria-hidden /> Restore
              </Button>
              <Button size="sm" variant="ghost" disabled={isPending} onClick={() => setConfirmDelete(true)} className="text-red-700 dark:text-red-400">
                Delete forever
              </Button>
            </>
          ) : (
            <>
              <label htmlFor={`status-${item.id}`} className="sr-only">
                Status for {title}
              </label>
              <select
                id={`status-${item.id}`}
                value={status}
                disabled={isPending}
                onChange={(event) => changeStatus(event.target.value as ApplicationStatus)}
                className={`status-control ${meta.badgeClass}`}
              >
                {APPLICATION_STATUS_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <RowMenu
                label={`More actions for ${title}`}
                items={[
                  { label: "Open details", Icon: FolderOpen, href: `/applications/${item.id}` },
                  ...(item.jobUrl ? [{ label: "View job posting", Icon: ArrowUpRight, href: item.jobUrl, external: true }] : []),
                  view === "archived"
                    ? { label: "Unarchive", Icon: ArchiveRestore, onSelect: () => run(() => unarchiveApplication(item.id), `Moved ${title} back to Active.`) }
                    : {
                        label: "Archive", Icon: Archive,
                        onSelect: () => run(() => archiveApplication(item.id), `Archived ${title}.`, () => unarchiveApplication(item.id)),
                      },
                  {
                    label: "Move to trash", Icon: Trash2,
                    danger: true,
                    onSelect: () => run(() => moveToTrash(item.id), `Moved ${title} to the trash.`, () => restoreFromTrash(item.id)),
                  },
                ]}
              />
            </>
          )}
      </div>

      <ConfirmDialog
        open={confirmDelete}
        title="Delete permanently?"
        confirmLabel="Delete forever"
        pendingLabel="Deleting..."
        pending={isPending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          run(() => deletePermanently(item.id), `Permanently deleted ${title}.`);
        }}
      >
        <p>
          <strong className="text-zinc-900 dark:text-zinc-100">{title}</strong> and its notes, job description, cover letter, and history will be
          deleted. This can&apos;t be undone.
        </p>
      </ConfirmDialog>
    </div>
  );
}

type MenuItem = { label: string; Icon: LucideIcon; danger?: boolean } & ({ href: string; external?: boolean } | { onSelect: () => void });

/** Small accessible overflow menu: Esc and outside click close it; arrow keys move between items. */
function RowMenu({ label, items }: { label: string; items: MenuItem[] }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    rootRef.current?.querySelector<HTMLElement>("[role=menuitem]")?.focus();
    function onDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [open]);

  function onKeyDown(event: React.KeyboardEvent) {
    const entries = [...(rootRef.current?.querySelectorAll<HTMLElement>("[role=menuitem]") ?? [])];
    const index = entries.indexOf(document.activeElement as HTMLElement);
    if (event.key === "Escape") {
      setOpen(false);
      buttonRef.current?.focus();
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      entries[(index + 1) % entries.length]?.focus();
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      entries[(index - 1 + entries.length) % entries.length]?.focus();
    }
  }

  const itemClass = (danger?: boolean) =>
    `flex items-center gap-2 w-full rounded-lg px-3 py-2 text-left text-sm ${
      danger ? "text-red-700 hover:bg-red-50 dark:text-red-400 dark:hover:bg-red-950/40" : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-200 dark:hover:bg-zinc-800"
    }`;

  return (
    <div ref={rootRef} className="relative" onKeyDown={onKeyDown}>
      <button
        ref={buttonRef}
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="grid size-9 place-items-center rounded-lg text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
      >
        <Ellipsis size={19} aria-hidden />
      </button>
      {open && (
        <div role="menu" aria-label={label} className="reveal absolute right-0 z-20 mt-1 w-48 rounded-xl border border-zinc-200 bg-white p-1 shadow-lg dark:border-zinc-800 dark:bg-zinc-900">
          {items.map((menuItem) =>
            "href" in menuItem ? (
              menuItem.external ? (
                <a key={menuItem.label} role="menuitem" href={menuItem.href} target="_blank" rel="noopener noreferrer" className={itemClass(menuItem.danger)} onClick={() => setOpen(false)}>
                  <menuItem.Icon size={16} aria-hidden />{menuItem.label}
                  <span className="sr-only"> (opens in a new tab)</span>
                </a>
              ) : (
                <Link key={menuItem.label} role="menuitem" href={menuItem.href} className={itemClass(menuItem.danger)} onClick={() => setOpen(false)}>
                  <menuItem.Icon size={16} aria-hidden />{menuItem.label}
                </Link>
              )
            ) : (
              <button
                key={menuItem.label}
                type="button"
                role="menuitem"
                className={itemClass(menuItem.danger)}
                onClick={() => {
                  setOpen(false);
                  menuItem.onSelect();
                }}
              >
                <menuItem.Icon size={16} aria-hidden />{menuItem.label}
              </button>
            )
          )}
        </div>
      )}
    </div>
  );
}

"use client";

import { useOptimistic, useState, useSyncExternalStore, useTransition, type ReactNode } from "react";
import { Board, type Layout } from "@/app/components/board";
import { useToast } from "@/app/components/toast";
import { updateJobApplicationStatus } from "@/lib/application-actions";
import { getStatusMeta } from "@/lib/application-status";
import type { ApplicationStatus } from "@/app/generated/prisma/enums";
import type { ListView } from "@/lib/schemas";
import { ApplicationListItem, type ListItem } from "./application-list-item";
import { ListToolbar } from "./list-toolbar";
import { useNewJob } from "./new-application-dialog";

function subscribe(listener: () => void) {
  window.addEventListener("storage", listener);
  return () => window.removeEventListener("storage", listener);
}

function preferredLayout(): Layout {
  try {
    const saved = localStorage.getItem("jt-layout");
    if (saved === "list" || saved === "board") return saved;
  } catch { /* Storage can be unavailable in private windows. */ }
  return window.matchMedia("(max-width: 959px)").matches ? "list" : "board";
}

export function ApplicationResults({ counts, items, view, status, children }: {
  counts: Record<ListView, number>;
  items: ListItem[];
  view: ListView;
  status?: ApplicationStatus;
  children: ReactNode;
}) {
  const preference = useSyncExternalStore<Layout>(subscribe, preferredLayout, () => "board");
  const [chosen, choose] = useState<Layout>();
  const layout = chosen ?? preference;
  const open = useNewJob();
  const toast = useToast();
  const [, start] = useTransition();
  const [visible, setVisible] = useOptimistic(items);

  function move(item: ListItem, next: ApplicationStatus) {
    start(async () => {
      setVisible(list => list.map(job => job.id === item.id ? { ...job, status: next } : job));
      const result = await updateJobApplicationStatus(item.id, next);
      if (result.ok) toast(`Status updated to ${getStatusMeta(next).label}.`, "success");
      else toast(result.error, "error");
    });
  }

  return (
    <>
      <ListToolbar counts={counts} layout={layout} setLayout={next => {
        choose(next);
        try { localStorage.setItem("jt-layout", next); } catch { /* Keep the choice in memory. */ }
      }} />
      {children}
      {items.length > 0 && (layout === "board" && view !== "trash" ? (
        <Board items={visible} filter={status} onMove={move} onAdd={view === "active" ? open : undefined}
          renderItem={item => <ApplicationListItem item={item} view={view} compact />} />
      ) : (
        <ul className="reveal space-y-2.5">
          {items.map(item => <li key={item.id}><ApplicationListItem item={item} view={view} /></li>)}
        </ul>
      ))}
    </>
  );
}

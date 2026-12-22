"use client";

import { useEffect, useEffectEvent, useRef, useState, useTransition } from "react";
import { Archive, ArrowUpDown, BriefcaseBusiness, ListFilter, LoaderCircle, Search, Trash2 } from "lucide-react";
import { ViewToggle, type Layout } from "@/app/components/board";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { APPLICATION_STATUS_OPTIONS } from "@/lib/application-status";
import type { ListView } from "@/lib/schemas";
import { inputClass } from "@/app/components/ui";

const SORT_OPTIONS = [
  { value: "updated", label: "Recently updated" },
  { value: "created", label: "Recently added" },
  { value: "applied", label: "Date applied" },
  { value: "company", label: "Company A–Z" },
];

export function ListToolbar({ counts, layout, setLayout }: {
  counts: Record<ListView, number>;
  layout: Layout;
  setLayout: (layout: Layout) => void;
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [draft, setDraft] = useState<string | null>(null);
  const query = draft ?? params.get("q") ?? "";
  const searchRef = useRef<HTMLInputElement>(null);
  const tab = params.get("view");
  const view = tab === "trash" || tab === "archived" ? tab : "active";

  function update(changes: Record<string, string | null>) {
    const next = new URLSearchParams(params.toString());
    if (draft !== null) changes.q = draft.trim() || null;
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    next.delete("page"); // any filter change starts from page 1
    startTransition(() => {
      setDraft(null);
      router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false });
    });
  }

  // Use the current URL when the debounce finishes, so a sort change isn't lost.
  const submitSearch = useEffectEvent(() => update({}));
  useEffect(() => {
    if (draft === null) return;
    const timeout = setTimeout(submitSearch, 300);
    return () => clearTimeout(timeout);
  }, [draft]);

  // "/" focuses search.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key !== "/" || (event.target as HTMLElement).closest("input, textarea, select, dialog")) return;
      event.preventDefault();
      searchRef.current?.focus();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const tabs: Array<{ view: ListView; label: string; count: number; Icon: LucideIcon }> = [
    { view: "active", label: "Active", Icon: BriefcaseBusiness, count: counts.active },
    { view: "archived", label: "Archived", Icon: Archive, count: counts.archived },
    { view: "trash", label: "Trash", Icon: Trash2, count: counts.trash },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav aria-label="Application lists" className="list-tabs">
          {tabs.map(({ view: name, Icon, label, count }) => (
            <Link key={name} href={name === "active" ? pathname : `${pathname}?view=${name}`}
              aria-current={view === name ? "page" : undefined} scroll={false} onClick={() => setDraft(null)}>
              <Icon size={16} aria-hidden />{label} <span>{count}</span>
            </Link>
          ))}
        </nav>
        {view !== "trash" && <ViewToggle value={layout} onChange={setLayout} />}
      </div>
      <div role="search" className="filters" aria-busy={isPending}>
        <label>
          <span className="sr-only">Search applications</span>
          {isPending ? <LoaderCircle className="animate-spin" size={17} aria-hidden /> : <Search size={17} aria-hidden />}
          <input ref={searchRef} id="search" type="search" value={query} maxLength={100}
            onChange={event => setDraft(event.target.value)}
            placeholder="Search applications…" aria-keyshortcuts="/" className={inputClass()} />
          {!query && <kbd aria-hidden>/</kbd>}
        </label>
        {view !== "trash" && (
          <>
            <label>
              <span className="sr-only">Filter by status</span>
              <ListFilter size={17} aria-hidden />
              <select id="status-filter" value={params.get("status") ?? ""}
                onChange={event => update({ status: event.target.value || null })} className={inputClass()}>
                <option value="">All statuses</option>
                {APPLICATION_STATUS_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <label>
              <span className="sr-only">Sort by</span>
              <ArrowUpDown size={16} aria-hidden />
              <select id="sort" value={params.get("sort") ?? "updated"}
                onChange={event => update({ sort: event.target.value === "updated" ? null : event.target.value })} className={inputClass()}>
                {SORT_OPTIONS.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
          </>
        )}
      </div>
    </div>
  );
}

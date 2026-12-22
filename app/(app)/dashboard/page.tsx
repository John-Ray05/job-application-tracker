import { Suspense } from "react";
import Link from "next/link";
import { Archive, ArrowLeft, ArrowRight, BriefcaseBusiness, FileUp, SearchX, Trash2 } from "lucide-react";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { getDashboardMetrics, listApplications, purgeExpiredTrash } from "@/lib/applications";
import { getStatusMeta } from "@/lib/application-status";
import { reportError } from "@/lib/errors";
import { prisma } from "@/lib/prisma";
import { listQuerySchema, type ListQuery } from "@/lib/schemas";
import { CircuitPattern } from "@/app/components/brand";
import { PageHeader, Skeleton, buttonClass } from "@/app/components/ui";
import { ApplicationResults } from "./application-results";
import { EmptyTrashButton } from "./empty-trash-button";
import { Metrics } from "./metrics";
import { NewApplicationButton, NewApplicationDialog } from "./new-application-dialog";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

async function DashboardContent({ searchParams }: { searchParams: SearchParams }) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");
  const userId = session.user.id;

  const raw = await searchParams;
  const query: ListQuery = listQuerySchema.parse({
    q: first(raw.q) ?? "",
    status: first(raw.status),
    view: first(raw.view),
    sort: first(raw.sort),
    page: first(raw.page),
  });

  await purgeExpiredTrash(userId).catch((error) => reportError(error, { action: "purgeExpiredTrash", userId }));

  const [metrics, list, resume] = await Promise.all([
    getDashboardMetrics(userId),
    listApplications(userId, query),
    prisma.user.findUnique({ where: { id: userId }, select: { resumeFileName: true } }),
  ]);

  const firstName = session.user.name?.split(" ")[0];
  const filtered = Boolean(query.q || query.status);

  const items = list.items.map(item => ({
    id: item.id,
    company: item.company,
    role: item.role,
    status: item.status,
    location: item.location,
    salary: item.salary,
    jobUrl: item.jobUrl,
    appliedAt: item.appliedAt?.toISOString() ?? null,
    createdAt: item.createdAt.toISOString(),
    updatedAt: item.updatedAt.toISOString(),
    deletedAt: item.deletedAt?.toISOString() ?? null,
  }));

  return (
    <NewApplicationDialog>
      <div className="dashboard reveal mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <PageHeader
          title="Applications"
          description={firstName ? `Welcome back, ${firstName}.` : undefined}
          actions={<NewApplicationButton />}
        />
        <Metrics metrics={metrics} activeStatus={query.view === "active" ? query.status : undefined} />

        <section aria-labelledby="list-title" className="results space-y-4">
          <h2 id="list-title" className="sr-only">Application list</h2>
          <ApplicationResults
            counts={{ active: metrics.active, archived: metrics.archived, trash: metrics.trash }}
            items={items}
            view={query.view}
            status={query.status}
          >
            <div className="flex items-center justify-between gap-2 text-sm text-zinc-600 dark:text-zinc-400">
              <p aria-live="polite">
                {list.total.toLocaleString()} {list.total === 1 ? "application" : "applications"}
                {query.status ? ` · ${getStatusMeta(query.status).label}` : ""}
                {query.q ? ` matching “${query.q}”` : ""}
                {list.pageCount > 1 ? ` · ${items.length} on this page` : ""}
              </p>
              {query.view === "trash" && <EmptyTrashButton count={metrics.trash} />}
            </div>
            {!items.length && <EmptyState view={query.view} filtered={filtered} />}
          </ApplicationResults>

          {list.pageCount > 1 && <Pagination query={query} pageCount={list.pageCount} />}
        </section>
        {!resume?.resumeFileName && (
          <Link href="/settings#resume" className="resume-tip">
            <FileUp size={19} aria-hidden /> Import your resume to draft tailored cover letters <ArrowRight size={16} aria-hidden />
          </Link>
        )}
      </div>
    </NewApplicationDialog>
  );
}

function hrefFor(query: ListQuery, page: number) {
  const params = new URLSearchParams();
  if (query.q) params.set("q", query.q);
  if (query.status) params.set("status", query.status);
  if (query.view !== "active") params.set("view", query.view);
  if (query.sort !== "updated") params.set("sort", query.sort);
  if (page > 1) params.set("page", String(page));
  return `/dashboard${params.size ? `?${params}` : ""}`;
}

function Pagination({ query, pageCount }: { query: ListQuery; pageCount: number }) {
  const page = Math.min(query.page, pageCount);
  return (
    <nav aria-label="Pagination" className="flex items-center justify-between gap-2 pt-2">
      {page > 1 ? (
        <Link href={hrefFor(query, page - 1)} className={buttonClass("secondary", "sm")}>
          <ArrowLeft size={15} aria-hidden /> Previous
        </Link>
      ) : (
        <span />
      )}
      <p className="text-sm text-zinc-600 dark:text-zinc-400">
        Page {page} of {pageCount}
      </p>
      {page < pageCount ? (
        <Link href={hrefFor(query, page + 1)} className={buttonClass("secondary", "sm")}>
          Next <ArrowRight size={15} aria-hidden />
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}

function EmptyState({ view, filtered }: { view: ListQuery["view"]; filtered: boolean }) {
  const Icon = filtered ? SearchX : view === "trash" ? Trash2 : view === "archived" ? Archive : BriefcaseBusiness;
  const content = filtered
    ? { title: "No matching applications", body: "Try a different search or clear the filters.", action: <Link href={view === "active" ? "/dashboard" : `/dashboard?view=${view}`} className={buttonClass("secondary")}>Clear filters</Link> }
    : view === "trash"
      ? { title: "Trash is empty", body: "Applications you delete stay here for 30 days before they're removed for good." }
      : view === "archived"
        ? { title: "Nothing archived", body: "Archive closed applications to keep your active list focused." }
        : { title: "Track your first application", body: "Add a role you’ve applied to or save one to come back to later.", action: <NewApplicationButton label="Add your first job" /> };
  return (
    <div className="empty-applications">
      <CircuitPattern />
      <div className="empty-symbol"><Icon size={24} aria-hidden /></div>
      <h3 className="text-xl tracking-tight font-semibold text-zinc-900 dark:text-zinc-100">{content.title}</h3>
      <p className="mx-auto mt-1 max-w-sm text-sm text-zinc-600 dark:text-zinc-400">{content.body}</p>
      {"action" in content && <div className="mt-4">{content.action}</div>}
    </div>
  );
}

function DashboardSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6" aria-busy="true" aria-label="Loading applications">
      <Skeleton className="h-9 w-48" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-20" />
        ))}
      </div>
      <Skeleton className="h-16" />
      {Array.from({ length: 4 }, (_, i) => (
        <Skeleton key={i} className="h-24" />
      ))}
    </div>
  );
}

export default function DashboardPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent searchParams={searchParams} />
    </Suspense>
  );
}

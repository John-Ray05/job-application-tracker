import { BriefcaseBusiness, Send, MessageCircleReply, Trophy, type LucideIcon } from "lucide-react";
import Link from "next/link";
import type { ApplicationStatus } from "@/app/generated/prisma/enums";
import { APPLICATION_STATUS_OPTIONS } from "@/lib/application-status";
import type { DashboardMetrics } from "@/lib/applications";

/** Bar segment colours per status, matching the badge hues. */
const SEGMENT: Record<ApplicationStatus, string> = {
  SAVED: "bg-violet-500",
  APPLIED: "bg-blue-500",
  INTERVIEWING: "bg-amber-500",
  OFFER: "bg-emerald-500",
  REJECTED: "bg-red-500",
  WITHDRAWN: "bg-zinc-300 dark:bg-zinc-700",
};

export function Metrics({ metrics, activeStatus }: { metrics: DashboardMetrics; activeStatus?: ApplicationStatus }) {
  const { byStatus, active } = metrics;
  return (
    <section aria-labelledby="metrics-title" className="space-y-4">
      <h2 id="metrics-title" className="sr-only">
        Summary
      </h2>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat Icon={BriefcaseBusiness} color="var(--ink)" label="Active" value={active.toLocaleString()} />
        <Stat Icon={Send} color="#337ee1" label="Applied this week" value={metrics.appliedThisWeek.toLocaleString()} />
        <Stat
          Icon={MessageCircleReply} color="#c37809" label="Response rate"
          value={metrics.responseRate === null ? "—" : `${Math.round(metrics.responseRate * 100)}%`}
          hint="Share of sent applications that reached an interview, offer, or rejection."
        />
        <Stat Icon={Trophy} color="#089b70" label="Offers" value={byStatus.OFFER.toLocaleString()} />
      </div>

      {active > 0 && (
        <div className="pipeline">
          <div className="pipeline-bar flex h-2 w-full overflow-hidden rounded-full bg-zinc-100 dark:bg-zinc-800" aria-hidden="true">
            {APPLICATION_STATUS_OPTIONS.map((option) =>
              byStatus[option.value] > 0 ? (
                <div key={option.value} className={SEGMENT[option.value]} style={{ width: `${(byStatus[option.value] / active) * 100}%` }} />
              ) : null
            )}
          </div>
          <ul className="mt-3 flex flex-wrap gap-1.5" aria-label="Filter by status">
            {APPLICATION_STATUS_OPTIONS.map((option) => {
              const selected = activeStatus === option.value;
              return (
                <li key={option.value}>
                  <Link
                    href={selected ? "/dashboard" : `/dashboard?status=${option.value}`}
                    scroll={false}
                    aria-current={selected ? "true" : undefined}
                    className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium transition ${
                      selected
                        ? "border-brand-500 bg-brand-50 text-brand-900 dark:bg-brand-950 dark:text-brand-100"
                        : "border-zinc-200 text-zinc-700 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:bg-zinc-800"
                    }`}
                  >
                    <span aria-hidden="true" className={`size-2 rounded-full ${SEGMENT[option.value]}`} />
                    {option.label}
                    <span className="tabular-nums text-zinc-500 dark:text-zinc-400">{byStatus[option.value]}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}

function Stat({ label, value, hint, Icon, color }: {
  label: string; value: string; hint?: string; Icon: LucideIcon; color: string;
}) {
  return (
    <div className="stat" title={hint}>
      <span className="stat-icon" style={{ color }}><Icon size={21} aria-hidden /></span>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
        {hint && <span className="sr-only">{hint}</span>}
      </div>
    </div>
  );
}

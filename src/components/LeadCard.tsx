import Link from "next/link";
import { format, formatDistanceToNow } from "date-fns";
import StatusBadge from "./StatusBadge";
import type { Lead } from "@/types";
import clsx from "clsx";

interface LeadCardProps {
  lead: Lead;
  /** Whether to show as compact kanban card (default) or expanded list row */
  variant?: "kanban" | "list";
}

function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

export default function LeadCard({ lead, variant = "kanban" }: LeadCardProps) {
  const isKanban = variant === "kanban";
  const timeAgo = formatDistanceToNow(lead.createdAt, { addSuffix: true });

  return (
    <Link
      href={`/dashboard/leads/${lead.id}`}
      className={clsx(
        "block card card-hover animate-fade-in",
        isKanban ? "p-3.5" : "flex items-center gap-4 px-4 py-3"
      )}
    >
      {isKanban ? (
        // ── Kanban card layout ─────────────────────────────────────────────
        <div className="space-y-2.5">
          <div className="flex items-start justify-between gap-2">
            <div className="w-8 h-8 rounded-full bg-sage-light flex items-center justify-center text-xs font-semibold text-sage-dark flex-shrink-0">
              {getInitials(lead.name)}
            </div>
            <span className="text-xs text-slate-400 whitespace-nowrap">{timeAgo}</span>
          </div>

          <div>
            <p className="font-medium text-sm text-ink leading-snug">{lead.name}</p>
            {lead.company && (
              <p className="text-xs text-slate-DEFAULT mt-0.5 truncate">{lead.company}</p>
            )}
          </div>

          <p className="text-xs text-slate-400 truncate">{lead.email}</p>

          {lead.assignedToUid ? (
            <div className="flex items-center gap-1.5">
              <div className="w-4 h-4 rounded-full bg-fog border border-border flex items-center justify-center text-[9px] font-semibold text-slate-DEFAULT">
                {lead.assignedToName
                  ? getInitials(lead.assignedToName)
                  : "?"}
              </div>
              <span className="text-xs text-slate-400 truncate">
                {lead.assignedToName ?? "Assigned"}
              </span>
            </div>
          ) : (
            <span className="text-xs text-slate-400 italic">Unassigned</span>
          )}
        </div>
      ) : (
        // ── List row layout ────────────────────────────────────────────────
        <>
          <div className="w-8 h-8 rounded-full bg-sage-light flex items-center justify-center text-xs font-semibold text-sage-dark flex-shrink-0">
            {getInitials(lead.name)}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-medium text-sm text-ink">{lead.name}</p>
            <p className="text-xs text-slate-DEFAULT truncate">
              {lead.company ? `${lead.company} · ` : ""}{lead.email}
            </p>
          </div>
          <div className="hidden sm:block text-xs text-slate-400 whitespace-nowrap">
            {lead.assignedToUid
              ? lead.assignedToName ?? "Assigned"
              : "Unassigned"}
          </div>
          <StatusBadge status={lead.status} size="sm" />
          <div className="hidden md:block text-xs text-slate-400 whitespace-nowrap min-w-[80px] text-right">
            {timeAgo}
          </div>
        </>
      )}
    </Link>
  );
}

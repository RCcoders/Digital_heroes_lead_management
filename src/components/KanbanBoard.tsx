import LeadCard from "./LeadCard";
import { NoLeadsEmpty } from "./EmptyState";
import type { Lead, LeadStatus } from "@/types";
import { STATUS_CONFIG, LEAD_STATUSES } from "@/types";
import clsx from "clsx";

interface KanbanBoardProps {
  leads: Lead[];
}

export default function KanbanBoard({ leads }: KanbanBoardProps) {
  const leadsByStatus = LEAD_STATUSES.reduce<Record<LeadStatus, Lead[]>>(
    (acc, status) => {
      acc[status] = leads.filter((l) => l.status === status);
      return acc;
    },
    { new: [], contacted: [], qualified: [], won: [], lost: [] }
  );

  return (
    <div
      className="flex gap-4 overflow-x-auto pb-4 scrollbar-thin"
      role="region"
      aria-label="Lead pipeline kanban board"
    >
      {LEAD_STATUSES.map((status) => {
        const config = STATUS_CONFIG[status];
        const columnLeads = leadsByStatus[status];

        return (
          <div
            key={status}
            className="flex-shrink-0 w-64 flex flex-col"
            aria-label={`${config.label} column`}
          >
            {/* Column header */}
            <div className="flex items-center justify-between mb-3 px-1">
              <div className="flex items-center gap-2">
                <span
                  className={clsx(
                    "w-2 h-2 rounded-full",
                    config.dotClass
                  )}
                />
                <span className="text-sm font-medium text-ink">
                  {config.label}
                </span>
              </div>
              <span className="text-xs font-medium text-slate-400 tabular-nums">
                {columnLeads.length}
              </span>
            </div>

            {/* Lead cards */}
            <div className="flex flex-col gap-2.5 min-h-[120px]">
              {columnLeads.length === 0 ? (
                <div className="flex items-center justify-center h-20 rounded-lg border border-dashed border-border">
                  <span className="text-xs text-slate-400">No leads</span>
                </div>
              ) : (
                columnLeads.map((lead) => (
                  <LeadCard key={lead.id} lead={lead} variant="kanban" />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

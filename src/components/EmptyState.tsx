import clsx from "clsx";

interface EmptyStateProps {
  title: string;
  description?: string;
  action?: React.ReactNode;
  icon?: React.ReactNode;
  className?: string;
}

// ── Default icon: Inbox ──────────────────────────────────────────────────────
function InboxIcon() {
  return (
    <svg
      className="w-8 h-8 text-sage-muted"
      fill="none"
      viewBox="0 0 24 24"
      stroke="currentColor"
      strokeWidth={1.25}
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4"
      />
    </svg>
  );
}

export default function EmptyState({
  title,
  description,
  action,
  icon,
  className,
}: EmptyStateProps) {
  return (
    <div
      className={clsx(
        "flex flex-col items-center justify-center py-16 px-8 text-center",
        className
      )}
    >
      {/* Icon container with sage tint */}
      <div className="w-16 h-16 rounded-2xl bg-sage-light flex items-center justify-center mb-5">
        {icon ?? <InboxIcon />}
      </div>

      {/* Use the display font for the headline — makes empty states feel considered, not generic */}
      <h3 className="font-display text-xl text-ink mb-2">{title}</h3>

      {description && (
        <p className="text-sm text-slate-DEFAULT max-w-xs leading-relaxed mb-6">
          {description}
        </p>
      )}

      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

// ── Specific empty states ────────────────────────────────────────────────────
export function NoLeadsEmpty({ isFiltered }: { isFiltered?: boolean }) {
  return (
    <EmptyState
      title={isFiltered ? "Nothing matches this filter." : "No leads yet."}
      description={
        isFiltered
          ? "Try clearing your filters or switching to a different status."
          : "Leads submitted via the public form will appear here. Share the link to get started."
      }
      icon={
        <svg className="w-8 h-8 text-sage-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.25}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
        </svg>
      }
    />
  );
}

export function NoNotesEmpty() {
  return (
    <EmptyState
      title="No notes yet."
      description="Add context, next steps, or anything useful to remember about this lead."
      icon={
        <svg className="w-8 h-8 text-sage-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.25}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
        </svg>
      }
    />
  );
}

export function NoUsersEmpty() {
  return (
    <EmptyState
      title="No team members yet."
      description="Add your first team member to start assigning leads."
    />
  );
}

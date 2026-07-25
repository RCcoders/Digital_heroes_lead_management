"use client";

// Must not be statically prerendered — uses Firebase Firestore real-time subscriptions
export const dynamic = "force-dynamic";

import { useEffect, useMemo, useState } from "react";
import {
  collection,
  query,
  where,
  orderBy,
  onSnapshot,
  getDocs,
  type Query,
} from "firebase/firestore";
import { getClientDb } from "@/lib/firebase";
import { leadConverter, userProfileConverter } from "@/lib/firestore-converters";
import { useAuth } from "@/context/AuthContext";
import StatusBadge from "@/components/StatusBadge";
import LeadCard from "@/components/LeadCard";
import KanbanBoard from "@/components/KanbanBoard";
import { LeadTableSkeleton, KanbanSkeleton } from "@/components/SkeletonLoader";
import { NoLeadsEmpty } from "@/components/EmptyState";
import type { Lead, LeadStatus, UserProfile } from "@/types";
import { LEAD_STATUSES, STATUS_CONFIG } from "@/types";
import clsx from "clsx";
import Link from "next/link";

type ViewMode = "list" | "kanban";

const STATUS_FILTER_OPTIONS: Array<{ value: LeadStatus | ""; label: string }> = [
  { value: "", label: "All statuses" },
  ...LEAD_STATUSES.map((s) => ({ value: s, label: STATUS_CONFIG[s].label })),
];

export default function DashboardPage() {
  const { user } = useAuth();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<LeadStatus | "">("");
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<ViewMode>("list");
  const [users, setUsers] = useState<UserProfile[]>([]);

  const isAdmin = user?.role === "admin";

  // ── Fetch users list (admin only, for assignment mapping) ──────────────────
  useEffect(() => {
    if (!isAdmin) return;
    const usersRef = collection(getClientDb(), "users").withConverter(userProfileConverter);
    getDocs(usersRef).then((snap) => {
      setUsers(snap.docs.map((d) => d.data()));
    });
  }, [isAdmin]);

  // ── Firestore real-time subscription ──────────────────────────────────────
  useEffect(() => {
    if (!user) return;

    const leadsRef = collection(getClientDb(), "leads").withConverter(leadConverter);
    let q: Query<Lead>;

    if (isAdmin) {
      // Admins see everything
      q = query(leadsRef, orderBy("createdAt", "desc"));
    } else {
      // Members see only their own + unassigned leads
      // Firestore doesn't support OR queries on different fields easily,
      // so we fetch two queries and merge client-side
      q = query(
        leadsRef,
        where("assignedToUid", "==", user.uid),
        orderBy("createdAt", "desc")
      );
    }

    const unsub = onSnapshot(
      q,
      (snapshot) => {
        const data = snapshot.docs.map((doc) => doc.data());
        setLeads(data);
        setLoading(false);
      },
      (err) => {
        console.error("[Leads] Snapshot error:", err);
        setError("Failed to load leads. Please refresh.");
        setLoading(false);
      }
    );

    return unsub;
  }, [user, isAdmin]);

  // Also subscribe to unassigned leads for members
  useEffect(() => {
    if (!user || isAdmin) return;

    const leadsRef = collection(getClientDb(), "leads").withConverter(leadConverter);
    const unassignedQ = query(
      leadsRef,
      where("assignedToUid", "==", null),
      orderBy("createdAt", "desc")
    );

    const unsub = onSnapshot(unassignedQ, (snapshot) => {
      const unassigned = snapshot.docs.map((doc) => doc.data());
      setLeads((prev) => {
        // Merge: keep existing (assigned to me) + unassigned, dedupe by id
        const existing = prev.filter((l) => l.assignedToUid === user.uid);
        const merged = [...existing, ...unassigned].reduce<Lead[]>((acc, lead) => {
          if (!acc.find((l) => l.id === lead.id)) acc.push(lead);
          return acc;
        }, []);
        return merged.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      });
    });

    return unsub;
  }, [user, isAdmin]);

  // ── Client-side filtering (status + search) ────────────────────────────────
  const filteredLeads = useMemo(() => {
    let result = leads;
    if (statusFilter) {
      result = result.filter((l) => l.status === statusFilter);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (l) =>
          l.name.toLowerCase().includes(q) ||
          l.email.toLowerCase().includes(q) ||
          (l.company ?? "").toLowerCase().includes(q)
      );
    }
    
    return result.map(l => ({
      ...l,
      assignedToName: l.assignedToUid
        ? (l.assignedToUid === user?.uid 
            ? user.displayName || "You" 
            : users.find(u => u.uid === l.assignedToUid)?.name)
        : undefined
    }));
  }, [leads, statusFilter, searchQuery, users, user]);

  const isFiltered = Boolean(statusFilter || searchQuery.trim());

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Leads</h1>
          <p className="text-sm text-slate-DEFAULT mt-0.5">
            {loading
              ? "Loading…"
              : `${leads.length} lead${leads.length !== 1 ? "s" : ""}${isAdmin ? " total" : " in your queue"}`}
          </p>
        </div>

        {/* View toggle */}
        <div className="flex items-center gap-2">
          <div className="flex rounded-md border border-border overflow-hidden">
            <button
              onClick={() => setViewMode("list")}
              id="view-list"
              className={clsx(
                "px-3 py-1.5 text-sm transition-colors",
                viewMode === "list"
                  ? "bg-ink text-white"
                  : "bg-surface text-slate-DEFAULT hover:bg-fog"
              )}
              aria-pressed={viewMode === "list"}
              title="List view"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 10h16M4 14h16M4 18h16" />
              </svg>
            </button>
            <button
              onClick={() => setViewMode("kanban")}
              id="view-kanban"
              className={clsx(
                "px-3 py-1.5 text-sm transition-colors border-l border-border",
                viewMode === "kanban"
                  ? "bg-ink text-white"
                  : "bg-surface text-slate-DEFAULT hover:bg-fog"
              )}
              aria-pressed={viewMode === "kanban"}
              title="Kanban view"
            >
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Filters bar */}
      <div className="flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[180px] max-w-xs">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
          </svg>
          <input
            id="leads-search"
            type="search"
            placeholder="Search leads…"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="input pl-9 text-sm"
          />
        </div>

        {/* Status filter tabs */}
        <div className="flex items-center gap-1 flex-wrap">
          {STATUS_FILTER_OPTIONS.map(({ value, label }) => (
            <button
              key={value}
              onClick={() => setStatusFilter(value as LeadStatus | "")}
              className={clsx(
                "px-3 py-1 rounded-full text-xs font-medium transition-colors",
                statusFilter === value
                  ? "bg-ink text-white"
                  : "bg-surface border border-border text-slate-DEFAULT hover:bg-fog"
              )}
            >
              {label}
              {value && !loading && (
                <span className="ml-1.5 text-[10px] opacity-70">
                  {leads.filter((l) => l.status === value).length}
                </span>
              )}
            </button>
          ))}
        </div>
      </div>

      {/* Content area */}
      {error ? (
        <div className="card p-6 text-center">
          <p className="text-sm text-crimson-DEFAULT">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="btn-secondary mt-4 text-sm"
          >
            Reload page
          </button>
        </div>
      ) : loading ? (
        viewMode === "list" ? (
          <LeadTableSkeleton rows={7} />
        ) : (
          <KanbanSkeleton />
        )
      ) : viewMode === "kanban" ? (
        filteredLeads.length === 0 ? (
          <NoLeadsEmpty isFiltered={isFiltered} />
        ) : (
          <KanbanBoard leads={filteredLeads} />
        )
      ) : filteredLeads.length === 0 ? (
        <NoLeadsEmpty isFiltered={isFiltered} />
      ) : (
        <div className="card divide-y divide-border">
          {/* Table header */}
          <div className="hidden sm:grid grid-cols-[1fr_auto_auto_auto] items-center gap-4 px-4 py-2.5 text-xs font-medium text-slate-400 uppercase tracking-wide">
            <span>Lead</span>
            <span className="w-28 text-center">Assigned to</span>
            <span className="w-20 text-center">Status</span>
            <span className="w-20 text-right">Added</span>
          </div>
          {filteredLeads.map((lead) => (
            <LeadCard key={lead.id} lead={lead} variant="list" />
          ))}
        </div>
      )}
    </div>
  );
}

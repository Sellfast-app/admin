"use client";

import { useMemo, useState } from "react";
import { DataToolbar } from "@/components/admin/data-toolbar";
import { DataTable, type Column } from "@/components/admin/data-table";
import { LiveBadge } from "@/components/admin/live-badge";
import { useAdminList, type AdminUserRow } from "@/lib/admin-client";
import { MetricState } from "@/components/admin/metric-state";
import { SummaryCards } from "@/components/admin/summary-cards";
import { UserRowActions } from "@/components/admin/user-row-actions";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight } from "lucide-react";

const tabs = ["All", "Nigeria", "Kenya", "Ghana", "United Kingdom"];

export default function UsersPage() {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("All");
  const [page, setPage] = useState(1);

  const state = useAdminList<AdminUserRow>("users", { search, country: tab, page }, { limit: 50 });
  const { rows, live, loading } = useMemo(
    () => ({
      rows: state.rows ?? [],
      live: state.live,
      loading: state.loading,
    }),
    [state.rows, state.live, state.loading]
  );

  const filtered = useMemo(
    () => (live ? rows : rows.filter((user) => tab === "All" || user.country === tab)),
    [rows, live, tab]
  );

  const columns: Column<AdminUserRow>[] = [
    {
      key: "name",
      header: "Merchant",
      render: (user) => (
        <div>
          <p className="text-sm font-medium">{user.name}</p>
          <p className="text-xs text-muted-foreground">{user.email}</p>
        </div>
      ),
    },
    { key: "country", header: "Country" },
    { key: "businessType", header: "Business type" },
    { key: "stores", header: "Stores" },
    { key: "status", header: "Status" },
    { key: "joined", header: "Joined" },
  ];

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold">Users</h1>
          <p className="text-xs text-muted-foreground">
            {live ? `${state.total} registered merchants` : "Registered merchants"}
          </p>
        </div>
        <LiveBadge live={live} loading={loading} />
      </div>

      {live && !loading && state.summary && <SummaryCards items={[
        { label: "Total users", value: Number(state.summary.totalUsers ?? 0).toLocaleString() },
        { label: "Active users", value: Number(state.summary.activeUsers ?? 0).toLocaleString(), hint: "Verified accounts" },
        { label: "Inactive users", value: Number(state.summary.inactiveUsers ?? 0).toLocaleString(), hint: "Unverified accounts" },
        ...(Number(state.summary.suspendedUsers ?? 0) > 0
          ? [{ label: "Suspended users", value: Number(state.summary.suspendedUsers).toLocaleString(), hint: "Blocked from sign in" }]
          : []),
      ]} />}

      <DataToolbar
        search={search}
        onSearchChange={value => { setSearch(value); setPage(1); }}
        searchPlaceholder="Search name or email..."
        tabs={tabs}
        activeTab={tab}
        onTabChange={value => { setTab(value); setPage(1); }}
        showExport={false}
      />

      <MetricState loading={loading} error={state.error} refresh={state.refresh} empty={false}>
        <DataTable
          columns={columns}
          rows={filtered}
          emptyMessage="No merchants match your filters"
          renderRowActions={(user) => (
            <UserRowActions user={user} onSuspended={state.refresh} />
          )}
        />
      </MetricState>
      {live && state.lastPage > 1 && <div className="flex items-center justify-end gap-3 text-sm">
        <span>Page {page} of {state.lastPage}</span>
        <Button variant="outline" size="icon" aria-label="Previous page" disabled={loading || page <= 1} onClick={() => setPage(p => p - 1)}><ChevronLeft size={16} /></Button>
        <Button variant="outline" size="icon" aria-label="Next page" disabled={loading || page >= state.lastPage} onClick={() => setPage(p => p + 1)}><ChevronRight size={16} /></Button>
      </div>}
    </div>
  );
}

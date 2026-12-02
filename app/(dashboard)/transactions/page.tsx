"use client";

import { useState } from "react";
import { DataToolbar } from "@/components/admin/data-toolbar";
import { DataTable, type Column } from "@/components/admin/data-table";
import { LiveBadge } from "@/components/admin/live-badge";
import { useAdminList, type AdminTransactionRow } from "@/lib/admin-client";
import { formatCurrency, type Currency } from "@/lib/admin-types";
import { MetricState } from "@/components/admin/metric-state";
import { SummaryCards } from "@/components/admin/summary-cards";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ChevronLeft, ChevronRight } from "lucide-react";

const tabs = ["All", "Successful", "Pending", "Failed", "Abandoned"];

type CurrencySummary = {
  currency: string;
  totalRevenue: number;
  totalMarkupRevenue: number;
  totalPlatformFeesRevenue: number;
};

function currencyBreakdown(rows: CurrencySummary[], field: keyof Omit<CurrencySummary, "currency">) {
  if (!rows.length) return "—";
  return <div className="space-y-1 text-base">{rows.map(row => (
    <div key={row.currency} className="whitespace-nowrap">{formatCurrency(Number(row[field] ?? 0), row.currency as Currency)}</div>
  ))}</div>;
}

export default function TransactionsPage() {
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("All");
  const [gateway, setGateway] = useState("all");
  const [page, setPage] = useState(1);

  const state = useAdminList<AdminTransactionRow>("transactions", {
    search,
    status: tab === "All" ? undefined : tab,
    gateway: gateway === "all" ? undefined : gateway,
    page,
  }, { limit: 50 });
  const rows = state.rows ?? [];
  const { live, loading } = state;
  const currencyTotals = Array.isArray(state.summary?.currencies)
    ? state.summary.currencies as CurrencySummary[]
    : [];

  const columns: Column<AdminTransactionRow>[] = [
    { key: "reference", header: "Reference" },
    { key: "gateway", header: "Gateway" },
    { key: "store", header: "Store" },
    {
      key: "amount",
      header: "Amount",
      render: (txn) => formatCurrency(txn.amount, txn.currency as Currency),
    },
    {
      key: "platformMarkup",
      header: "Platform markup",
      render: (txn) => formatCurrency(txn.platformMarkup ?? 0, txn.currency as Currency),
    },
    {
      key: "platformFee",
      header: "Platform fee",
      render: (txn) => (
        <span className="font-medium text-primary">{formatCurrency(txn.platformFee, txn.currency as Currency)}</span>
      ),
    },
    {
      key: "deliveryPayable",
      header: "Delivery payable",
      render: (txn) => formatCurrency(txn.deliveryPayable ?? 0, txn.currency as Currency),
    },
    {
      key: "vendorAmount",
      header: "Vendor amount",
      render: (txn) => formatCurrency(txn.vendorAmount ?? 0, txn.currency as Currency),
    },
    { key: "status", header: "Status" },
    { key: "date", header: "Date" },
  ];

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-lg font-semibold">Transactions</h1>
          <p className="text-xs text-muted-foreground">
            Customer total, Swiftree markup and fee, delivery payable, and vendor earnings
          </p>
        </div>
        <LiveBadge live={live} loading={loading} />
      </div>

      {live && !loading && state.summary && <SummaryCards items={[
        { label: "Total transactions", value: Number(state.summary.totalTransactions ?? 0).toLocaleString() },
        { label: "Total revenue", value: currencyBreakdown(currencyTotals, "totalRevenue"), hint: "Successful payments by currency" },
        { label: "Total markup revenue", value: currencyBreakdown(currencyTotals, "totalMarkupRevenue") },
        { label: "Total platform fees", value: currencyBreakdown(currencyTotals, "totalPlatformFeesRevenue") },
      ]} />}

      <div className="flex flex-col gap-3 xl:flex-row xl:items-start">
        <div className="min-w-0 flex-1">
          <DataToolbar
            search={search}
            onSearchChange={value => { setSearch(value); setPage(1); }}
            searchPlaceholder="Search reference or store..."
            tabs={tabs}
            activeTab={tab}
            onTabChange={value => { setTab(value); setPage(1); }}
            showExport={false}
          />
        </div>
        <Select value={gateway} onValueChange={value => { setGateway(value); setPage(1); }}>
          <SelectTrigger className="h-9 w-full xl:w-[150px]" aria-label="Filter by payment provider">
            <SelectValue placeholder="All providers" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All providers</SelectItem>
            <SelectItem value="paystack">Paystack</SelectItem>
            <SelectItem value="seerbit">SeerBit</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <MetricState loading={loading} error={state.error} refresh={state.refresh} empty={false}>
        <DataTable columns={columns} rows={rows} emptyMessage="No transactions match your filters" />
      </MetricState>
      {state.live && state.lastPage > 1 && <div className="flex items-center justify-end gap-3 text-sm">
        <span>Page {page} of {state.lastPage}</span>
        <Button variant="outline" size="icon" aria-label="Previous page" disabled={state.loading || page <= 1} onClick={() => setPage(value => value - 1)}><ChevronLeft size={16} /></Button>
        <Button variant="outline" size="icon" aria-label="Next page" disabled={state.loading || page >= state.lastPage} onClick={() => setPage(value => value + 1)}><ChevronRight size={16} /></Button>
      </div>}
    </div>
  );
}

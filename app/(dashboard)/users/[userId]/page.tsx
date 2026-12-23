"use client";

import { useMemo } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ArrowLeft, Copy, ExternalLink, RotateCw } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { SummaryCards } from "@/components/admin/summary-cards";
import { useAdminDetail } from "@/lib/admin-client";

type UserLink = {
  storefront: string | null;
  linkInBio: string | null;
  webChat: string | null;
  whatsappBot: string | null;
  qrCode: string | null;
};

type UserStore = {
  id: string;
  name: string;
  slug: string | null;
  businessType: string | null;
  description: string | null;
  currency: string;
  country: string | null;
  isManuallyClosed: boolean;
  links: UserLink;
  sales: {
    orders: number;
    ordersValue: number;
    paidOrders: number;
    paidValue: number;
    transactions: number;
    transactionsValue: number;
  };
};

export type AdminUserDetail = {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    city: string | null;
    state: string | null;
    lga: string | null;
    country: string | null;
    verified: boolean;
    status: string;
    suspendedAt: string | null;
    suspensionReason: string | null;
    joined: string | null;
    subscription: { plan: string; status: string; amount: number; currency: string; interval: string; nextPaymentDate: string | null } | null;
  };
  stores: UserStore[];
  sales: {
    orders: number;
    ordersValue: number;
    paidOrders: number;
    paidValue: number;
    transactions: number;
    transactionsValue: number;
    currency: string;
    recentOrders: Array<{
      id: string;
      reference: string;
      store: string | null;
      customer: string;
      amount: number;
      status: string;
      paymentStatus: string;
      channel: string;
      date: string | null;
    }>;
  };
};

const money = (value: number, currency: string) =>
  `${currency} ${new Intl.NumberFormat("en", { maximumFractionDigits: 2 }).format(value)}`;

const dateText = (value: string | null) =>
  value ? new Date(value).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—";

function Row({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <div className="flex items-start justify-between gap-4 py-1.5 text-sm">
      <span className="text-muted-foreground">{label}</span>
      <span className="text-right font-medium">{value || "—"}</span>
    </div>
  );
}

function LinkRow({ label, url }: { label: string; url: string | null }) {
  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      toast.success(`${label} link copied`);
    } catch {
      toast.error("Could not copy the link");
    }
  };

  return (
    <div className="flex items-center justify-between gap-3 border-t py-2 first:border-t-0">
      <span className="w-32 shrink-0 text-xs text-muted-foreground">{label}</span>
      {url ? (
        <a
          href={url.startsWith("/") ? url : url}
          target="_blank"
          rel="noreferrer"
          className="flex min-w-0 flex-1 items-center gap-1 truncate text-sm text-primary hover:underline"
        >
          <span className="truncate">{url}</span>
          <ExternalLink className="h-3 w-3 shrink-0" />
        </a>
      ) : (
        <span className="flex-1 text-sm text-muted-foreground">Not set</span>
      )}
      <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Copy ${label} link`} disabled={!url} onClick={copy}>
        <Copy className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}

export default function UserDetailPage() {
  const params = useParams<{ userId: string }>();
  const userId = params?.userId;
  const { data, loading, error, refresh } = useAdminDetail<AdminUserDetail>(userId ? `users/${userId}` : null);

  const totals = useMemo(() => {
    if (!data) return null;
    return [
      { label: "Orders", value: data.sales.orders.toLocaleString() },
      { label: "Sales value", value: money(data.sales.ordersValue, data.sales.currency) },
      { label: "Paid orders", value: data.sales.paidOrders.toLocaleString(), hint: money(data.sales.paidValue, data.sales.currency) },
      { label: "Transactions", value: data.sales.transactions.toLocaleString(), hint: money(data.sales.transactionsValue, data.sales.currency) },
    ];
  }, [data]);

  return (
    <div className="space-y-5 p-4 sm:p-6">
      <div className="flex items-center gap-3">
        <Button variant="outline" size="icon" aria-label="Back to users" asChild>
          <Link href="/users"><ArrowLeft className="h-4 w-4" /></Link>
        </Button>
        <div>
          <h1 className="text-lg font-semibold">{data?.user.name || "User details"}</h1>
          <p className="text-xs text-muted-foreground">{data?.user.email || userId}</p>
        </div>
        {data && (
          <Badge variant="secondary" className="ml-auto">
            {data.user.status}
          </Badge>
        )}
      </div>

      {loading && <Skeleton className="h-48 w-full rounded-md" aria-label="Loading user details" />}

      {!loading && error && (
        <div role="alert" className="flex min-h-48 flex-col items-center justify-center gap-3">
          <p className="text-sm text-muted-foreground">{error}</p>
          <Button variant="outline" onClick={refresh}><RotateCw size={16} />Retry</Button>
        </div>
      )}

      {!loading && !error && data && (
        <>
          {totals && <SummaryCards items={totals} />}

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader><CardTitle className="text-sm">Vendor details</CardTitle></CardHeader>
              <CardContent className="divide-y-0">
                <Row label="Email" value={data.user.email} />
                <Row label="Phone" value={data.user.phone} />
                <Row label="Country" value={data.user.country} />
                <Row label="State" value={data.user.state} />
                <Row label="City" value={data.user.city} />
                <Row label="Verified" value={data.user.verified ? "Yes" : "No"} />
                <Row label="Joined" value={dateText(data.user.joined)} />
                <Row label="Subscription" value={data.user.subscription ? `${data.user.subscription.plan} (${data.user.subscription.status})` : "None"} />
                {data.user.suspendedAt && (
                  <Row label="Suspended" value={`${dateText(data.user.suspendedAt)} — ${data.user.suspensionReason || "No reason given"}`} />
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader><CardTitle className="text-sm">Sales summary</CardTitle></CardHeader>
              <CardContent>
                <Row label="Orders" value={String(data.sales.orders)} />
                <Row label="Sales value" value={money(data.sales.ordersValue, data.sales.currency)} />
                <Row label="Paid orders" value={`${data.sales.paidOrders} (${money(data.sales.paidValue, data.sales.currency)})`} />
                <Row label="Transactions" value={`${data.sales.transactions} (${money(data.sales.transactionsValue, data.sales.currency)})`} />
                <Row label="Stores" value={String(data.stores.length)} />
              </CardContent>
            </Card>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-semibold">Stores and links</h2>
            {data.stores.length === 0 && (
              <p className="rounded-xl border bg-card p-4 text-sm text-muted-foreground">This vendor has no store yet.</p>
            )}
            {data.stores.map((store) => (
              <Card key={store.id}>
                <CardHeader className="flex-row items-center justify-between gap-3 space-y-0">
                  <div>
                    <CardTitle className="text-sm">{store.name}</CardTitle>
                    <p className="text-xs text-muted-foreground">
                      {store.businessType || "No business type"} · {store.country || "Country not set"}
                      {store.isManuallyClosed ? " · Store closed" : ""}
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {store.sales.orders} orders · {money(store.sales.ordersValue, store.currency)}
                  </span>
                </CardHeader>
                <CardContent>
                  <LinkRow label="Storefront" url={store.links.storefront} />
                  <LinkRow label="Link in bio" url={store.links.linkInBio} />
                  <LinkRow label="Web chat" url={store.links.webChat} />
                  <LinkRow label="WhatsApp bot" url={store.links.whatsappBot} />
                  <LinkRow label="QR code" url={store.links.qrCode} />
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="rounded-xl border bg-card">
            <div className="border-b p-4 text-sm font-semibold">Recent orders</div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Reference</TableHead>
                  <TableHead>Store</TableHead>
                  <TableHead>Customer</TableHead>
                  <TableHead>Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.sales.recentOrders.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="h-24 text-center text-sm text-muted-foreground">
                      No orders yet
                    </TableCell>
                  </TableRow>
                ) : (
                  data.sales.recentOrders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="text-sm font-medium">{order.reference}</TableCell>
                      <TableCell className="text-sm">{order.store || "—"}</TableCell>
                      <TableCell className="text-sm">{order.customer}</TableCell>
                      <TableCell className="text-sm">{money(order.amount, data.sales.currency)}</TableCell>
                      <TableCell className="text-sm">{order.status}</TableCell>
                      <TableCell className="text-sm">{dateText(order.date)}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </>
      )}
    </div>
  );
}

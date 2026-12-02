import type { ReactNode } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export function SummaryCards({ items }: { items: Array<{ label: string; value: ReactNode; hint?: string }> }) {
  return (
    <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4" aria-label="Table metrics">
      {items.map(item => (
        <Card key={item.label} className="min-w-0 gap-3 rounded-md py-4 shadow-none">
          <CardHeader className="px-4 py-0">
            <CardTitle className="text-sm font-medium text-muted-foreground">{item.label}</CardTitle>
          </CardHeader>
          <CardContent className="px-4">
            <div className="break-words text-xl font-semibold tabular-nums">{item.value}</div>
            {item.hint && <p className="mt-1 text-xs text-muted-foreground">{item.hint}</p>}
          </CardContent>
        </Card>
      ))}
    </section>
  );
}

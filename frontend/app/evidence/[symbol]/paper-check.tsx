import type { Interval } from "@/lib/chart-data";

export function PaperCheck({ symbol, interval, children }: {
  symbol: string;
  interval?: Interval;
  children: React.ReactNode;
}) {
  const title = interval ? `Paper check · ${symbol} · ${interval}` : `Paper check · ${symbol}`;
  return (
    <section aria-label={title} className="paper-check my-3 rounded-xl border border-[var(--line)] px-3 py-2 text-sm">
      <p className="font-semibold text-[var(--green)]">{title}</p>
      {children}
    </section>
  );
}

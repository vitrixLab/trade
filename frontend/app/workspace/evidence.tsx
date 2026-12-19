import { ArrowRight, Layers } from "lucide-react";
import Link from "next/link";
import { formatDemoTime, type DemoPlan } from "@/lib/demo-plans";

export function EvidenceCard({ evidence }: { evidence: DemoPlan["evidence"] }) {
  const href = "/evidence/" + evidence.symbol.toLowerCase();
  return (
    <section className="evidence-card" aria-label="Synthetic evidence">
      <header><span><Layers size={15} aria-hidden="true" /> Synthetic evidence</span><span>{evidence.symbol}</span></header>
      <h2><Link className="inline-flex min-h-11 items-center gap-2 underline decoration-1 underline-offset-4" href={href}>{evidence.name} <ArrowRight size={20} aria-hidden="true" /></Link></h2>
      <dl>{evidence.measures.map(([label, value]) => (
        <div key={label}><dt>{label}</dt><dd>{value}</dd></div>
      ))}</dl>
      <footer>
        <time dateTime={evidence.observedAt}>{formatDemoTime(evidence.observedAt)}</time>
        <Link href={href}>{evidence.source} <ArrowRight size={14} aria-hidden="true" /></Link>
      </footer>
    </section>
  );
}

import { notFound } from "next/navigation";
import { chartPairs } from "@/lib/chart-data";
import { demoPlans } from "@/lib/demo-plans";

function isKnownSymbol(slug: string) {
  return chartPairs.some(pair => pair.symbol.toLowerCase() === slug)
    || demoPlans.some(plan => plan.evidence.symbol.toLowerCase() === slug);
}

// This layout runs outside the segment's loading boundary. Validate before
// streaming the skeleton, while the response can still carry HTTP 404.
export default async function SymbolLayout({ children, params }: {
  children: React.ReactNode;
  params: Promise<{ symbol: string }>;
}) {
  if (!isKnownSymbol((await params).symbol)) notFound();
  return children;
}

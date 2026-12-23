import { notFound } from "next/navigation";
import { collectionSymbols } from "@/lib/collection";

function isKnownSymbol(slug: string) {
  return collectionSymbols.some(symbol => symbol.toLowerCase() === slug);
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

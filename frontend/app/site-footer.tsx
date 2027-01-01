import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-[var(--line)] text-sm text-[var(--muted)]">
      <div className="frame flex flex-wrap items-center justify-between gap-x-6 py-5">
        <p>&copy; {new Date().getUTCFullYear()} Trade Analysis</p>
        <div className="flex flex-wrap gap-x-5">
          <Link className="py-3 underline" href="/terms">Terms of use</Link>
          <Link className="py-3 underline" href="/privacy">Privacy policy</Link>
          <Link className="py-3 underline" href="/accessibility">Accessibility</Link>
        </div>
      </div>
    </footer>
  );
}

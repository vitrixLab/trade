import { ReadingLocation } from "./reading-return";
import { SkipLink } from "./skip-link";
import Link from "next/link";
import type { Metadata } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource/instrument-serif/latin-400.css";
import "@fontsource/instrument-serif/latin-400-italic.css";
import "./globals.css";
import "./feed-theme.css";

export const metadata: Metadata = {
  title: "Trade Analysis — Research Workspace",
  description: "AI-powered trading research with human-in-the-loop approval",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <SkipLink/>
        <ReadingLocation/>
        <span id="external-tab-note" hidden>Opens in a new tab</span>
        {children}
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
      </body>
    </html>
  );
}

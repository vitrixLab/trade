import { ReadingLocation } from "./reading-return";
import { SkipLink } from "./skip-link";
import { SiteFooter } from "./site-footer";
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
        <SiteFooter/>
      </body>
    </html>
  );
}

import Link from "next/link";
import { SiteNotice } from "../site-notice";

export const metadata = {
  title: "Accessibility — Trade Analysis",
  description: "Learn how to navigate Trade Analysis by keyboard, pause chart updates, read data tables and report an accessibility barrier.",
};

export default function Page() {
  return <SiteNotice title="Accessibility">
      <section><h2>Navigate with a keyboard</h2>
        <p>Press Tab to reach Skip to content. On <Link href="/charts">Pair charts</Link>, choose a market and press Show chart. On crypto plots, use Left and Right to inspect bars and Home and End to reach the oldest and latest. Use Pause updates and Data table to review numbers at your own pace.</p></section>
      <section><h2>Embedded charts</h2>
        <p>Gold and EUR/USD use external chart controls. Use Skip interactive chart or follow the saved price link for a text observation. The saved value may come from a different provider and does not represent a full price history.</p></section>
      <section><h2>Report a barrier</h2>
        <p>Tell your workspace administrator which page, task, browser and assistive technology were involved. Omit personal or financial data. Screen reader and user testing are ongoing. No conformance certification is claimed.</p></section>
  </SiteNotice>;
}

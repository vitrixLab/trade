import { SourceLink } from "@/app/source-link";
import { SiteNotice } from "../site-notice";

export const metadata = {
  title: "Privacy policy — Trade Analysis",
  description: "Find out how Trade Analysis handles demo sessions, member account data, browser storage and requests to external services.",
};

export default function Page() {
  return <SiteNotice title="Privacy policy">
      <section><h2>QA test account</h2>
        <p>Your browser checks the demo username and password locally. It sends an empty sign-in request to this site, which sets a session cookie for sample pages. This opens public examples only and creates no member account or workspace membership. Signing out clears the demo cookie. Practice positions and test order receipts are stored in this browser, separately for guests, shared demos and individual sessions. Others using this browser profile can see shared examples. Clear site data to remove local records. Plan notes and earlier versions stay in browser storage. Local QA can copy order events and plan prices to a separate SQLite database on the test machine. Notes are omitted from that copy.</p></section>
      <section><h2>Member accounts and workspace data</h2>
        <p>Member sign-in uses a separate session cookie. Protected features require an individual grant that can expire or be revoked. The service processes account identifiers, email, display name and workspace membership to provide access. Submitted plans and review decisions in member workspaces are sent to the research backend. Signing out ends access through the session and does not delete server records.</p></section>
      <section><h2>On this device</h2>
        <p>Review markers and market bookmarks use local storage. Demo plan progress uses session storage for the tab. Clear site data in your browser to remove local preferences and cookies. Downloaded files stay on your device until you remove them.</p></section>
      <section><h2>Requests and external services</h2>
        <p>Hosting services receive network information such as IP address and requested path. The API tester sends a request from your browser to the selected destination only when you choose Send request or Test key. If you supply an API key, the destination receives it in a request header. Market requests use the site backend. Opening a gold or EUR/USD chart also loads an external frame from <SourceLink href="https://www.tradingview.com/privacy-policy/">TradingView</SourceLink>, which receives browser and network information. Google sign-in, when enabled, contacts Google.</p></section>
      <section><h2>Finance news and blog</h2>
        <p>Likes and saves store article links on this browser. They remain visible to anyone using the same browser profile after sign-out. Clear site data to remove them. Publisher photos, the default newspaper illustration and blog photographs load from this site. Copy link puts the public story address on your clipboard.</p></section>
      <section><h2>Member articles</h2>
        <p>The editor can keep an encrypted draft in this tab for up to one hour. The server stores a recovery key tied to your account and active workspace memberships. Choose Discard draft to clear the current draft.</p>
        <p>When you submit a post, we store the article, title, account identifier, submission time and review status. Editors can review the text. Approved titles and articles are public under a community byline. Contact the editorial team through your private support channel to request withdrawal.</p></section>
      <section><h2>Privacy requests</h2>
        <p>Contact your workspace administrator through your existing private channel about account data, retention or deletion. Do not post personal information or session details in public issues.</p></section>
  </SiteNotice>;
}

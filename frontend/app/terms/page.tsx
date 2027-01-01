import { SourceLink } from "@/app/source-link";
import { SiteNotice } from "../site-notice";
import { outlets } from "@/lib/headlines";
import { articles } from "../finance-research-plus/fixtures";
import { publishers } from "../finance-research-plus/institutions";

export const metadata = {title:"Terms of use — Trade Analysis"};

export default function Page() {
  return <SiteNotice title="Terms of use">
      <section><h2>Research and simulation</h2>
        <p>Use this preview to study markets and review sample plans. Prices may be delayed or incomplete. A simulated decision does not submit an order. Check price, timestamp and provider independently before relying on a result.</p></section>
      <section id="paper-trading" className="scroll-mt-24"><h2>Paper trading</h2>
        <p>Solo practice uses one purchase and sale at your chosen prices. The $10,000 entry cap includes fees. Each side costs 0.10%, rounded to cents. A saved quote may differ from the chart. Practice positions and receipts are saved per pair in this browser. A demo order ticket records a separate example without changing your practice position.</p>
        <h3>Workspace review</h3>
        <p>Each exercise uses a price you enter. A buy uses that price. A bid simulates buying when the example price is at or below your limit. An ask simulates selling when the example price is at or above your limit. The fee increases the purchase cost or reduces sale proceeds. Unfilled bids and asks expire immediately without a fee. The simulation assumes exact fills, a 0.10% fee and a separate $10,000 cap per exercise.</p>
        <p>Only the author can replay the latest version once, after a different reviewer approves it and within 24 hours of submission. Your workspace retains the analysis, decision and replay record. Bot drafts remain inactive. No broker connection, live order or background monitoring is provided.</p>
      </section>
      <section><h2>Accounts and responsible use</h2>
        <p>Use only workspaces you are authorized to access. Keep credentials private. Do not upload brokerage secrets or use the preview as your only record of a decision.</p></section>
      <section id="credits" className="scroll-mt-24"><h2>Third-party credits</h2>
        <p>Cryptocurrency logos come from <SourceLink href="https://cryptologos.cc/logos/">CryptoLogos</SourceLink>.
          Interface icons come from <SourceLink href="https://lucide.dev/">Lucide</SourceLink>.
          We use DM Sans and Instrument Serif via <SourceLink href="https://fontsource.org/">Fontsource</SourceLink>.</p>
        <p>Google provides optional account sign-in. OpenRouter connects AI research requests to the model provider identified on each result.</p>
      </section>
      <section id="market-data" className="scroll-mt-24"><h2>Market data and attribution</h2>
        <p>Charts and prices identify their providers. Keep attribution with research exports and check provider permissions before redistribution. The copyright notice covers the site’s original material. Third-party data, software and marks belong to their respective owners.</p>
        <p><SourceLink href="https://www.tradingview.com/policies/">TradingView</SourceLink> controls the interactive charts for XAU/USD and EUR/USD. Each saved price is a separate observation and does not represent the history shown in the chart.</p>
        <p>Crypto charts use Binance.US prices in USD. When updates are enabled, prices refresh once a minute. The latest bar may still change.</p>
        <p><SourceLink href="https://www.tradingview.com/">TradingView Lightweight Charts™ Copyright (с) 2025 TradingView, Inc.</SourceLink></p>
      </section>
      <section><h2>Financial sources</h2>
        <p>Market sources include Binance.US, Gold API, Frankfurter, the European Central Bank and OANDA through TradingView.
          World Bank indicators appear under <SourceLink href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</SourceLink>. We format and compare the figures for display.</p>
      </section>
      <section id="institutional-credits"><h2>Financial publications and institutional marks</h2>
        <p>Finance Research+ uses names and initials to identify publishers. We created the initials badges for this site. The institutions do not sponsor or endorse our summaries or analysis.</p>
        <p>Original publications, logos, seals and trademarks belong to their respective rights holders. These terms grant no permission to reproduce them. Check the publisher&apos;s usage policy before reusing material.</p>
        <ul className="list-disc space-y-2 pl-5">
          {[...new Set(articles.map(item => item.institution))].sort().map(name => {
            const publisher = publishers[name];
            return <li key={name}>{publisher ? <SourceLink href={publisher.policy}>{name}</SourceLink> : name}</li>;
          })}
        </ul>
      </section>
      <section><h2>News and publisher images</h2>
        <p>Our news feed links to {outlets.map(([name]) => name).join(", ")}. Headlines and featured images belong to their respective publishers, photographers or rights holders. Follow each story’s source link for the original publication.</p>
      </section>
      <section><h2>Photography and third-party images</h2>
        <p>The default news illustration and Trade Analysis blog photographs come from <SourceLink href="https://unsplash.com/">Unsplash</SourceLink> under the <SourceLink href="https://unsplash.com/license">Unsplash License</SourceLink>. We label substitute news photos “Illustration” to distinguish them from publisher images.</p>
        <p>Photographers and other rights holders retain their rights. Our site copyright excludes third-party images. This notice grants no separate rights to depicted people, trademarks or artwork.</p>
      </section>
      <section><h2>Open-source software</h2>
        <p>The web app uses Next.js, React, Tailwind CSS, clsx, tailwind-merge, Sharp and fast-xml-parser. The backend uses Python, FastAPI, Pydantic and SQLAlchemy. Each project retains its own license and notices.</p>
      </section>
  </SiteNotice>;
}

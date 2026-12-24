import Link from "next/link";
import { requirePage } from "@/lib/server-access";
import { SiteHeader } from "@/app/site-header";
import { RelatedRail } from "@/app/related-rail";
import styles from "@/app/order-review.module.css";

export const metadata = { title: "How the estimate works | Transaction plans" };

export default async function EstimatePage() {
  const path = "/approvals/estimate";
  const access = await requirePage("/approvals", path);
  return <>
    <SiteHeader current={path} access={access}/>
    <main id="main" className={'feed-layout ' + styles.page}>
      <nav aria-label="Transaction plans" className={'feed-rail ' + styles.nav}>
        <Link href="/approvals">&larr; Back to transaction plans</Link>
      </nav>
      <article className={'feed-stream ' + styles.stream}>
        <div className="feed-card">
          <header><strong>Illustrative buy order</strong><small>Simulation</small></header>
          <h1>How the estimate works</h1>
          <p>Buying 100 shares at USD 100.00 each gives an order value of USD 10,000.00. The model estimates USD 7.00 in trading costs for this purchase.</p>
          <section className={'trade-scallops ' + styles.ticket}>
            <h2>Cost breakdown</h2>
            <dl>
              <div><dt>Spread &middot; 5 basis points</dt><dd>USD 5.00</dd></div>
              <div><dt>Slippage &middot; 2 basis points</dt><dd>USD 2.00</dd></div>
              <div><dt>Estimated cost &middot; 0.07%</dt><dd>USD 7.00</dd></div>
            </dl>
          </section>
          <p>One basis point is 0.01%. On this order, each basis point costs USD 1.00.</p>
        </div>
        <section className="feed-card space-y-3">
          <h2>What the model includes</h2>
          <p><strong>Spread</strong> accounts for buying above the midpoint between the bid and ask. This example assumes half the spread costs 5 basis points.</p>
          <p><strong>Slippage</strong> allows for a difference between the expected price and the fill price.</p>
          <p>The model rounds the share price and each cost to cents, rounding half cents up. It adds the two costs for one side of the trade. A sale would have its own estimate.</p>
          <h2>What to check separately</h2>
          <p>Broker commissions, minimum fees, exchange charges and taxes are excluded. Check your broker&apos;s current fee schedule before comparing net returns.</p>
          <small>USD synthetic model v1</small>
        </section>
      </article>
      <RelatedRail topic="portfolio"/>
    </main>
  </>;
}

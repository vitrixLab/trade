import { SourceLink } from "@/app/source-link";
import { SiteNotice } from "../site-notice";

export const metadata = {title:"Terms of use — Trade Analysis"};

export default function Page() {
  return <SiteNotice title="Terms of use">
      <section><h2>Research and simulation</h2>
        <p>Use this preview to study markets and review sample plans. Prices may be delayed or incomplete. A simulated decision does not submit an order. Check price, timestamp and provider independently before relying on a result.</p></section>
      <section><h2>Accounts and responsible use</h2>
        <p>Use only workspaces you are authorized to access. Keep credentials private. Do not upload brokerage secrets or use the preview as your only record of a decision.</p></section>
      <section><h2>Market data and attribution</h2>
        <p>Charts and prices identify their providers. Keep attribution with research exports and check provider permissions before redistribution. The copyright notice covers the site’s original material. Third-party data, software and marks belong to their respective owners.</p>
        <p>Embedded charts are provided by <SourceLink href="https://www.tradingview.com/policies/">TradingView</SourceLink>. Crypto charts use TradingView Lightweight Charts™ and Binance.US market data.</p></section>
      <section><h2>Photography and third-party images</h2>
        <p>The default news illustration and Trade Analysis blog illustrations are locally hosted photographs from <SourceLink href="https://unsplash.com/">Unsplash</SourceLink> and used under the <SourceLink href="https://unsplash.com/license">Unsplash License</SourceLink>. These photographs remain the property of their respective photographers or rights holders; they are not owned by Trade and are not covered by Trade’s copyright claim over original site content. The Unsplash License generally permits use without attribution, although credit is appreciated. Where practical, Trade links to Unsplash and describes each image with relevant alternative text. Do not assume that this notice grants rights to third-party trademarks, people, artwork or other separately protected material appearing in a photograph. Third-party image rights remain with their respective owners.</p></section>
  </SiteNotice>;
}

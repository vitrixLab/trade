import Link from "next/link";
import { posts } from "@/lib/posts";
import { EditorialImage } from "./editorial-image";

const topics = {
  markets: ["reading-gold", "unfinished-candles", "reading-a-spread"],
  charts: ["unfinished-candles", "matching-intervals", "reading-a-spread"],
  news: ["source-trail", "matching-intervals", "reading-gold"],
  portfolio: ["missing-prices", "reading-a-spread", "matching-intervals"],
  research: ["matching-intervals", "source-trail", "unfinished-candles"],
};

export function RelatedRail({ topic, exclude = [] }: {
  topic: keyof typeof topics; exclude?: string[];
}) {
  const order = topics[topic];
  const articles = [...posts].filter(post => !exclude.includes(post.slug))
    .sort((a, b) => {
      const rank = (slug: string) => order.includes(slug) ? order.indexOf(slug) : order.length;
      return rank(a.slug) - rank(b.slug);
    }).slice(0, 3);
  if (!articles.length) return null;
  return <aside className="related-rail" aria-label="Related reading">
    <h2>Related reading</h2>
    <ul>{articles.map(post => <li key={post.slug}>
      <Link href={"/blog/" + post.slug} prefetch={false}>
        <EditorialImage id={post.slug} size="menu" alt="" />
        <span>{post.title}<small>{post.topic}</small></span>
      </Link>
    </li>)}</ul>
  </aside>;
}

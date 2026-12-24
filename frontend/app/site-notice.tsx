import { JumpLink } from "@/app/skip-link";
import { RelatedRail } from "@/app/related-rail";
import Link from "next/link";
import { readAccess } from "@/lib/server-access";
import { SiteHeader } from "./site-header";

const notices = [
  ["/terms", "Terms of use"],
  ["/privacy", "Privacy policy"],
  ["/accessibility", "Accessibility"],
];

export async function SiteNotice({title, children}:{title:string;children:React.ReactNode}) {
  return <>
    <SiteHeader current="" access={await readAccess()} />
    <main className="feed-layout" id="main">
      <div className="feed-rail">
        <Link className="inline-block py-3 underline" href="/">← Overview</Link>
        <h1 id="notice-title" tabIndex={-1}>{title}</h1>
        <p className="text-sm">Trade Analysis · Development preview</p>
        <nav aria-label="Site notices" className="mt-4 flex flex-wrap gap-1 md:flex-col">
          {notices.map(([href,label]) => (
            <Link key={href} href={href} aria-current={title === label ? "page" : undefined}
              className="inline-flex min-h-11 items-center rounded-lg px-3 text-sm underline underline-offset-4 hover:bg-white aria-[current=page]:bg-[#dae7d8] aria-[current=page]:font-bold">
              {label}
            </Link>
          ))}
        </nav>
      </div>
      <article aria-labelledby="notice-title" className="feed-stream space-y-4 leading-7 [&_h2]:mb-2 [&_h2]:text-xl [&_h2]:font-semibold [&_a]:underline [&_a]:underline-offset-4 [&_p+p]:mt-4 [&_p]:max-w-[68ch]">
        {children}
        <JumpLink target="notice-title" className="inline-flex min-h-11 items-center font-semibold">Back to top ↑</JumpLink>
      </article>
      <RelatedRail topic="research"/>
    </main>
  </>;
}

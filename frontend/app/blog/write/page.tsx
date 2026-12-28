import { RelatedRail } from "@/app/related-rail";
import { withDestination } from "@/lib/access";
import Link from "next/link";
import { readAccess } from "@/lib/server-access";
import { SiteHeader } from "../../site-header";
import { Editor } from "./editor";

export const metadata = {title:"Write a post — Trade Analysis",robots:{index:false}};

export default async function Write() {
  const access = await readAccess();
  return <>
    <SiteHeader current="/blog/write" access={access}/>
    <main id="main" className="feed-layout">
      <div className="feed-rail">
        <Link className="inline-block py-3 underline" href="/blog">← Research blog</Link>
        <h1>Write a post</h1>
        <p>Paid members can submit original research for editorial review. Only approved work can appear publicly.</p>
      </div>
      <div className="feed-stream">
        <section>
          {access.unavailable ? <p>Account verification is unavailable. Try again later.</p> :
            access.role === "demo" ? <p>Publishing is unavailable in the sample workspace.</p> :
            access.role !== "user" ? <Link className="inline-block py-3 underline" href={withDestination("/login", "/blog/write")}>Sign in to check your membership</Link> :
            access.needsSetup ? <Link className="inline-block py-3 underline" href={withDestination("/account", "/blog/write")}>Finish setting up your profile</Link> : <Editor/>}
        </section>
      </div>
      <RelatedRail topic="research"/>
    </main>
  </>;
}

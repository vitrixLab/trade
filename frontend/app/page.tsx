import { Suspense } from "react";
import { PageSkeleton } from "./page-skeletons";
import { canOpen } from "@/lib/access";
import { reviewRecords } from "@/lib/review-records";
import { readAccess } from "@/lib/server-access";
import { ReviewHome } from "./review-workspace";
import { SiteHeader } from "./site-header";

// Keep the overview fallback local so deep links can redirect before streaming.
export default function Home() {
  return <Suspense fallback={<PageSkeleton kind="home" />}><Overview /></Suspense>;
}

async function Overview() {
  const access = await readAccess();
  return <>
    <SiteHeader current="/" access={access} />
    <ReviewHome records={reviewRecords.filter(record => canOpen(access, record.path))} />
  </>;
}

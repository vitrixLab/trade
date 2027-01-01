import { canOpen } from "@/lib/access";
import { reviewRecords } from "@/lib/review-records";
import { readAccess } from "@/lib/server-access";
import { reviewEntry } from "@/lib/access";
import { ReviewHome } from "./review-workspace";
import { SiteHeader } from "./site-header";

export const metadata = {
  description: "Explore market prices, follow finance news and review sample trade plans in the Trade Analysis workspace.",
};

export default async function Home() {
  const access = await readAccess();
  return <>
    <SiteHeader current="/" access={access} />
    <ReviewHome team={reviewEntry(access)} records={reviewRecords.filter(record => canOpen(access, record.path))} />
  </>;
}

import {notFound} from "next/navigation";

export const dynamic = "force-dynamic";
export const metadata = {robots:{index:false,follow:false}};

export default function Layout({children}:{children:React.ReactNode}) {
  if (process.env.FINANCE_RESEARCH_PILOT !== "1") notFound();
  return children;
}

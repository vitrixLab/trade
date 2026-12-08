import { redirect } from "next/navigation";
import { readAccess } from "@/lib/server-access";
import { SiteHeader } from "../../site-header";
import { GoogleRedirect } from "./google-redirect";

export const metadata = { title: "Continue with Google — Trade Analysis" };

export default async function GoogleLoginPage() {
  const access = await readAccess();
  if (access.unavailable) throw new Error("Could not verify your session.");
  if (access.role === "user") redirect("/account");
  return <><SiteHeader current="/login" access={access} /><main id="main" className="frame account-page">
    <div className="eyebrow"><span className="short-rule" /> Your account</div>
    <h1>Sign in to Trade Analysis</h1>
    <GoogleRedirect />
  </main></>;
}

import Link from "next/link";
import { readAccess } from "@/lib/server-access";
import { SiteHeader } from "../../site-header";

export const metadata = { title: "Finishing Google sign-in — Trade Analysis" };

export default async function GoogleCallbackPage({ searchParams }: {
  searchParams: Promise<{ code?: string; error?: string; error_description?: string }>;
}) {
  const params = await searchParams;
  const access = await readAccess();
  if (access.unavailable) throw new Error("Could not verify your session.");
  const message = params.error_description || (params.error === "access_denied"
    ? "You cancelled Google sign-in."
    : params.error ? "Google sign-in failed. Please try again." : "");
  return <><SiteHeader current="/login" access={access} /><main id="main" className="frame account-page">
    <div className="eyebrow"><span className="short-rule" /> Your account</div>
    <h1>Finishing sign-in</h1>
    {message ? <div className="account-feedback">
      <p role="alert">{message}</p>
      <Link className="quiet-link" href="/login">Try signing in again</Link>
    </div> : params.code ? <section className="account-card" aria-label="Google callback">
      <h2>Google authorization response received</h2>
      <p>Google returned an authorization response to this browser.</p>
      <p>This page does not validate OAuth state, exchange an authorization code, or create an application session. You are not signed in.</p>
      <Link className="quiet-link" href="/login">Back to sign in</Link>
    </section> : <div className="account-feedback">
      <p role="alert">No Google sign-in response was found in this link.</p>
      <Link className="quiet-link" href="/login">Back to sign in</Link>
    </div>}
  </main></>;
}

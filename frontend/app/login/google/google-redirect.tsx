"use client";

import { useState } from "react";

const STATE_KEY = "google-signin-state";

function randomValue() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return btoa(String.fromCharCode(...bytes)).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

export function GoogleRedirect() {
  const [problem, setProblem] = useState("");
  const clientId = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;

  function start() {
    if (!clientId) {
      setProblem("Google sign-in is not configured for this site.");
      return;
    }
    const state = randomValue();
    sessionStorage.setItem(STATE_KEY, state);
    const query = new URLSearchParams({
      client_id: clientId,
      redirect_uri: window.location.origin + "/login/callback",
      response_type: "code",
      scope: "openid email profile",
      state,
      prompt: "select_account",
    });
    window.location.assign("https://accounts.google.com/o/oauth2/v2/auth?" + query.toString());
  }

  return <section className="account-card" aria-label="Google sign-in">
    <h2>Continue with Google</h2>
    <p>Choose your Google account on Google’s site, then come back here to finish signing in.</p>
    <button type="button" className="primary-action" onClick={start}>Continue with Google</button>
    {problem && <p role="alert">{problem}</p>}
  </section>;
}

"use client";

export default function PageError({ retry }: { retry: () => void }) {
  return <main id="main" className="feed-layout account-page">
    <h1>Page unavailable</h1>
    <div className="feed-stream"><p>The page could not be loaded. Please try again.</p>
    <button className="primary-action" onClick={retry}>Try again</button>
  </div>
    </main>;
}

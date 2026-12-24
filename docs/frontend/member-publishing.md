# Member publishing pilot

## Reading

The news feed displays nine headlines per page from the latest available snapshot. Headlines can move when publishers update their feeds. The overview and dashboard keep their compact previews.

The research blog displays three Trade Analysis articles per page. Each article has a permanent slug. Preserve existing slugs when editing frontend/lib/posts.ts. Member writing has its own paged index at /blog/community. A public member post uses /blog/community/{submission_id} and the byline Community contributor.

## Setup

Use the normal account metadata initializer against the target database before enabling submissions. For a standalone backend, run `python -m app.db.accounts` from backend with the application database configured. This adds blog_entitlements, blog_submissions and blog_recovery. Deploy the API before the frontend. Preview environments pointing at an older API cannot take submissions.

No billing integration is assumed. An authorized operator must verify payment independently, match the member's stable users.user_id, and set blog_entitlements.paid_until to the verified expiry as Unix seconds. Renewals update that row. To revoke access, expire it or remove it. Never take the expiry or user ID from the author form. A missing row grants no rights. Expiry prevents further submissions and access to the author's queue. It does not retract published work.

## Editorial review

1. The author signs in with a completed profile and opens /blog/write. The backend checks the session, origin and current entitlement on submission. The latest 20 submission titles and statuses are available to the author.
2. A trusted editor with restricted database access reads pending rows in blog_submissions. Confirm permission to publish, check claims and sources, remove private information through a revised submission, and review commercial disclosures. Treat submissions as plain text.
3. Record the decision using the specific submission_id. Only the exact status `published` makes a post public. Use `rejected` to decline or `withdrawn` to remove a post. Record the review decision in the editorial log. There is no browser control for approving your own post.
4. Verify the public URL while signed out. The public API serves title and body only for an approved article. Confirm withdrawn articles return 404 from the API.

Before scaling beyond the pilot, connect billing events to grants and revocations, add a scoped reviewer console with an audit trail, and set submission quotas and retention policy.

## Recovering an unfinished article

After verifying publishing access, the editor requests a recovery key from `POST /api/v1/auth/blog/recovery`. The API checks the authenticated author, paid membership and completed profile. Each author has one key valid for up to an hour. The next authorized request replaces an expired key or a key whose active workspace list has changed. Publishing access also works with an empty workspace list.

Treat the key and response as sensitive. Exclude the response body from logs and caches. The editor stores only encrypted draft data and recovery metadata in tab session storage. Sign back in as the same author in that tab before expiry. Successful submission and Discard draft clear the current draft. Closing the tab, clearing storage or losing access can prevent recovery. When recovery is unavailable, the form still works and warns the author to copy their text.

For QA, type a title and body and wait for the saved indicator. Reload and verify both fields. Switch accounts and verify the previous text is absent. Test expiry, membership removal, a rejected submission, discard and successful submission with disposable accounts.

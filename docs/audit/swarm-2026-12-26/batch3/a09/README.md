# A09 · Social actions, dashboards and publication

OpenAI Codex GPT-6, 26 December 2026 05:58–06:01 UTC. Local draft for [#135](https://github.com/vitrixLab/trade/issues/135) and [PR #136](https://github.com/vitrixLab/trade/pull/136). [QA v2](https://github.com/vitrixLab/trade/commit/6308ab21a3982bd859aa91b75ea820c349a5f285) and audit checkout a0b0e0d3e04f76ac087cd5fd41772d8051531de0 showed no frontend or backend diff. [Evidence index](cases.csv) retains Batch 1 lines, source assignees and aliases. Case IDs group evidence only. Backup and independent verifier unconfirmed. GitHub discussions P3, source links revision-pinned, run local and unpublished. No browser rerun here or status changes.

## Results and remaining checks

**A09-P · Publishing.** Two isolated SQLite tests passed, including [entitlement and visibility](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/tests/test_account.py#L88-L132) and the two-author probe below. Guests received 401 on private writes. Unpaid and expired authors received 403. The entitled author received 201 pending. Author B saw only B’s title. Three rejected or pending IDs returned guest 404 and no list entries. A manually published article remained public after expiry with title and body only. The [public filter](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/api/v1/endpoints/blog.py#L13-L36) and [private checks](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/api/v1/endpoints/account.py#L262-L325) match those results. Billing provisioning and editorial approval remain unverified.

**Retry risk for [#94](https://github.com/vitrixLab/trade/issues/94), proposed follow-up.** Repeating the identical request twice as one entitled author gave two 201 responses and two pending entries. The [editor](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/blog/write/editor.tsx#L75-L86) suggests checking recent posts after an uncertain response but the displayed list only updates after confirmed success. The [API](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/api/v1/endpoints/account.py#L308-L325) creates a fresh ID each time. Simulate a lost response after commit, refresh recent submissions and support retrying the same submission once without duplication. Preserve the ability to intentionally create a second submission. This is a new observation without a dedicated checkbox.

**A09-R · Reading.** [Cards](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/news-feed.tsx#L16-L55) store marks per URL and browser, shared across accounts on that browser. Copy uses the public article path [without query or holdings](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/news-feed.tsx#L114-L126). [Keyboard and offline coverage](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/e2e/news.spec.ts#L4-L58) tests Save and reload. Add Like removal and two-tab checks. Both tabs can read an empty array, then Save in A followed by Like in B can overwrite A's mark because each writes its initial state plus its own change. Static risk pending browser reproduction. [Images](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/e2e/news-images.spec.ts#L59-L105) have fallback cases. [Attribution](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/terms/page.tsx#L43-L47) leaves commercial permission and shared-comment moderation pending.

**A09-D · Dashboard.** [Protected snapshot](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/dashboard/sample/page.tsx#L9-L35), [sample labels, three textured cards, marker and link](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/dashboard/dashboard-view.tsx#L30-L78) and [tests](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/e2e/dashboard.spec.ts#L17-L226) support the bounded sample. Recheck same-tab return, blocked storage and cross-tab announcements in the coordinator run.

**A09-F · [#88 review](https://github.com/vitrixLab/trade/pull/88#pullrequestreview-6388891130).** The [503/no-store route](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/api/news/route.ts#L11-L22) and [regression cases](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/e2e/feed-recovery.spec.ts#L12-L69) cover outage recovery, decoded links and saved-provider credit. Keep the historical checkboxes pending run reconciliation.

- [Hydration thread](https://github.com/vitrixLab/trade/pull/88#discussion_r4957830867) remains unverified. [Bookmarks](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/market/collection/feed.tsx#L93-L103) read storage at initialization, but [series starts null](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/market-collection.tsx#L15-L33) so no saved-dependent cards render until fetch. [Reload case](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/e2e/collection-feed.spec.ts#L3-L23) lacks console assertions. Capture console and page errors on a preseeded direct saved-view reload.
- [Texture thread](https://github.com/vitrixLab/trade/pull/88#discussion_r4991934270) appears addressed on QA. [Class is unconditional](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/market/collection/feed.tsx#L47-L53). Confirm [flat and missing baselines plus forced colors](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/e2e/collection-feed.spec.ts#L25-L59) before resolution. Both threads refer to PR head 1df499f15623bf7a26c00d9bbcf053cf817f9bbc in the refreshed register.

**A09-S · [#54](https://github.com/vitrixLab/trade/issues/54) and [#89](https://github.com/vitrixLab/trade/issues/89).** No sponsor placement was identified in frontend app TSX. Matched sponsor suppression, buyer sessions, cost and cohort evidence remain pending product review. [Workspace retry](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/tests/test_workspace_plans.py#L523-L545) and [queue comparisons](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/tests/test_workspace_plans.py#L943-L1040) provide partial coverage. Obtain independent browser sessions, two workspaces, two dated retrieval observations, full queue evidence and authorized acceptance. Browser-local marks cannot establish pilot acceptance.

## Reproduction

From the backend directory with its dependencies installed, use Python with -B. Mocked sign-in, disposable data, no outside services. The two cases shared one fixture signing key to avoid mismatching the test client's cached key. Starlette emitted an HTTPX deprecation warning.

```python
import os,secrets,tempfile,unittest,sys
from pathlib import Path
sys.path.insert(0,"tests")
os.environ.update(SECRET_KEY=secrets.token_hex(32),DEBUG="false",ENVIRONMENT="development",OPENROUTER_API_KEY="",GOOGLE_CLIENT_ID="",BETA_INVITE_SHA256="")
with tempfile.TemporaryDirectory() as temp:
    os.environ["DATABASE_URL"]="sqlite:///"+str(Path(temp)/"db")
    from test_account import AccountTests,blog_entitlements,blog_submissions,sessions,select,update,time
    class Audit(AccountTests):
        @classmethod
        def setUpClass(cls):
            cls.key=AccountTests.key
        def test_two_authors(self):
            path="/api/v1/auth/blog/submissions"
            post={"title":"First","body":"A sufficiently long synthetic article body."}
            def authorize(i):
                self.client.cookies.clear()
                self.assertEqual(self.login(self.challenge(),sub="writer-"+i,email="writer"+i+"@example.test").status_code,200)
                self.assertEqual(self.client.post("/api/v1/auth/onboarding",json={"display_name":"Author "+i,"workspace_name":"Desk "+i}).status_code,200)
                with self.db() as db:
                    uid=(set(db.scalars(select(sessions.c.user_id)))-set(db.scalars(select(blog_entitlements.c.user_id)))).pop()
                    db.execute(blog_entitlements.insert().values(user_id=uid,paid_until=int(time.time())+600))
                    db.commit()
            authorize("1")
            for _ in range(2):
                self.assertEqual(self.client.post(path,json=post).status_code,201)
            a=self.client.get(path)
            print("A rows",len(a.json()),"cache",a.headers.get("cache-control"))
            self.assertEqual([x["status"] for x in a.json()],["pending","pending"])
            authorize("2")
            self.assertEqual(self.client.get(path).json(),[])
            self.assertEqual(self.client.post(path,json=dict(post,title="Second")).status_code,201)
            self.assertEqual([x["title"] for x in self.client.get(path).json()],["Second"])
            with self.db() as db:
                db.execute(update(blog_submissions).where(blog_submissions.c.title=="First").values(status="rejected"))
                db.commit()
                ids=list(db.scalars(select(blog_submissions.c.submission_id)))
            self.client.cookies.clear()
            self.assertEqual(self.client.get("/api/v1/blog").json()["entries"],[])
            self.assertEqual([self.client.get("/api/v1/blog/"+i).status_code for i in ids],[404]*3)
            self.assertEqual(self.client.get(path).status_code,401)
    tests=unittest.TestSuite([AccountTests("test_blog_submission_requires_current_entitlement"),Audit("test_two_authors")])
    result=unittest.TextTestRunner(verbosity=2).run(tests)
    sys.exit(not result.wasSuccessful())
```

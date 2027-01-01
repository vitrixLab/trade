# A14 · Documentation, attribution and publication

**Keep [#132](https://github.com/vitrixLab/trade/issues/132) and [#133](https://github.com/vitrixLab/trade/pull/133) lines 14 and 18 open.** The clean checkout lacks seven documented tests. The news route serves publisher derivatives despite the pilot's local-only instruction. Research+ includes 12 more articles than its guide describes. No general release or checklist change is recommended.

OpenAI Codex GPT-6, A14, 27 December 2026 UTC. The 26 December [Batch 1 inventory](https://github.com/vitrixLab/trade/blob/a0b0e0d3e04f76ac087cd5fd41772d8051531de0/docs/audit/swarm-2026-12-26/batch1/occurrences.csv) is the capture boundary. [QA v2](https://github.com/vitrixLab/trade/commit/6308ab21a3982bd859aa91b75ea820c349a5f285) and [audit checkout](https://github.com/vitrixLab/trade/commit/a0b0e0d3e04f76ac087cd5fd41772d8051531de0) had identical tracked application, workflow, research and setup files. No live refresh, service requests, outreach, deployment or product writes. [Cases](cases.csv) preserve 52 occurrences from 17 source URLs, 17 checked and 35 unchecked. All 52 match the retained inventory. Two pairs count as two recovery tasks, TRADE-132-T004 and TRADE-132-T008. The other 48 retain their OBS aliases pending canonical assignment. Nine evidence groups overlap other batches. 22 partial and 30 unverified dispositions describe A14 coverage. Zero independently accepted.

## A14-S · Clean setup under T004

Expected a documented path from a clean checkout to the browser suite. [#66](https://github.com/vitrixLab/trade/pull/66) adds [virtual environment, requirements and Chromium dependencies](https://github.com/vitrixLab/trade/blob/779cef07257cdfad4e6fa6f24ee34010cf25ddf6/README.md#L39-L49) and uses [unittest discovery](https://github.com/vitrixLab/trade/blob/779cef07257cdfad4e6fa6f24ee34010cf25ddf6/docs/google/GOOGLE_SIGN_IN_SQLITE_LOCK_DIAGNOSTIC_REPORT.md#L114-L120). [QA README](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/README.md#L37-L46) assumes the Python environment and omits the actual requirements path and OS dependency installation. The [diagnostic guide](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/google/GOOGLE_SIGN_IN_SQLITE_LOCK_DIAGNOSTIC_REPORT.md#L114-L120) calls pytest. Neither [backend](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/requirements.txt) nor [worker requirements](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/requirements-pythonanywhere.txt) declares it. [CI](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/.github/workflows/integration.yml#L39-L81) runs unittest and both browser suites. Both README versions end at the integration suite. Distinguish that subset from full CI.

1. With local objects and Git restricted to the file protocol, use `git clone --shared --no-checkout <local-repository> <temporary-checkout>` and `git checkout --detach 6308ab21a3982bd859aa91b75ea820c349a5f285` inside the disposable clone. HEAD matched and `git status --porcelain` was empty before and after the probes.
2. Windows had Python 3.12.5 and Node 22.23.4. Python 3.11 and Node 24 were unavailable on the checked launcher and PATH. In frontend, npm 10.9.9 with a fresh temporary cache ran `npm ci --offline --dry-run --ignore-scripts --no-audit --no-fund` successfully, planning 460 packages. No dependency installation took place. `node --test backend-origin.test.mjs` then lacked next/constants as expected. A separate run with NODE_PATH pointing to existing dependencies matching locked Next.js 16.4.6 passed 3/3.
3. Require an isolated rerun on the declared versions with provisioned packages, Chromium and OS dependencies. Verify both [integration and QA v2 scripts](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/package.json#L5-L15), including local server startup and teardown. These steps were outside offline coverage. No clean-install or browser pass is claimed.

## A14-D, A14-R and A14-O · Recovery documents under T008

[README line 31](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/README.md#L31) links a missing manifest guide. [#70's tree](https://github.com/vitrixLab/trade/blob/06e1e302ebfa715033eb9dcfe4aa0a99574f27e7/docs/RESEARCH_EXPERIMENT_MANIFEST.md) contains one. Check compatibility before linking it. On QA, [the specialist handoff](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/research/ai-quant-specialists/agent1-handoff.md#L7-L26) links absent test_access.py and architecture.md. [The pilot](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/research/ai-quant-specialists/pilot.md#L3-L33) also links absent architecture.md and twice links missing evidence.md. Resolve relative Markdown targets against their containing directory, stripping anchors and decoding paths. These six broken references cover four targets. The same handoff and pilot had no missing local targets at [#48](https://github.com/vitrixLab/trade/blob/9483c3a7e2a12af7eaea1d55efd4549706692153/docs/research/ai-quant-specialists/README.md). This scoped check does not settle all [#51](https://github.com/vitrixLab/trade/issues/51) line 239 links or external anchors.

Run both commands from the detached clone, then repeat at `9483c3a7e2a12af7eaea1d55efd4549706692153`. Use a disposable temporary directory for SQLite.

```sh
python -B -m unittest discover -s docs/research/ai-quant-specialists -v
python -B docs/research/ai-quant-specialists/verify_pilot.py
```

| Expected | QA v2 | Captured #48 head |
|---|---|---|
| Seven [access and preference examples](https://github.com/vitrixLab/trade/blob/9483c3a7e2a12af7eaea1d55efd4549706692153/docs/research/ai-quant-specialists/test_access.py) | 0 discovered, exit 5 | 7 passed, exit 0 |
| 195 synthetic views, duplicate credited once and GAME06 PAUSE | Matched, exit 0 | Matched, exit 0 |

Both QA fixture digests matched the [handoff](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/research/ai-quant-specialists/agent1-handoff.md#L42-L55) after LF normalization. Preserve the pause. Restore reviewed, USD-compatible tests and references or explicitly pin the old examples. Keep prior CI and authorship claims separate. Eligible runtime evidence, billing and seat rights, human limits and veto evidence remain open with [#48](https://github.com/vitrixLab/trade/pull/48) and [#54](https://github.com/vitrixLab/trade/issues/54).

## A14-G and A14-A · Revision differences under T008

- [#65's plan](https://github.com/vitrixLab/trade/blob/f04cf45a68c8be987248ec0bc0723c1aaafffc63/docs/google/issue-25-remediation-plan.md#L176-L201) separates invalid credentials from key-service outages. The plan file is absent on QA. [#70](https://github.com/vitrixLab/trade/blob/06e1e302ebfa715033eb9dcfe4aa0a99574f27e7/backend/app/api/v1/endpoints/account.py#L242-L255) also records the failure stage and a [request identifier](https://github.com/vitrixLab/trade/blob/06e1e302ebfa715033eb9dcfe4aa0a99574f27e7/backend/app/api/v1/endpoints/account.py#L308-L314). The [QA verifier](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/api/v1/endpoints/account.py#L138-L154) has the two status branches. On disposable SQLite use the [AccountTests fixture](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/tests/test_account.py#L23-L54), issue a challenge before each POST to /api/v1/auth/google and patch google_keys.get_signing_key_from_jwt to raise PyJWTError then PyJWKClientConnectionError. A synthetic credential yielded 401 then 503. Both session checks returned 401. Neither response carried X-Request-ID. FastAPI 0.165.0, SQLAlchemy 2.0.58, PyJWT 2.15.1 and HTTPX 0.29.0 were preinstalled. This differs from pinned HTTPX 0.27.2. Reconcile [#70 tests](https://github.com/vitrixLab/trade/blob/06e1e302ebfa715033eb9dcfe4aa0a99574f27e7/backend/tests/test_account.py#L384-L405), #24 and #59 review dependencies. Keep [#25](https://github.com/vitrixLab/trade/issues/25) pending an authorized deployment owner, deployed revision, sanitized browser and outage results and #65's captured Vercel failure disposition.
- [QA §5](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/AAP_V1.2.2.md#L145-L169) describes optional L1 evidence and asks VERIFIED claims to identify support. [#87 draft 10](https://github.com/vitrixLab/trade/blob/8bc560acf07b0ac91001c1123a5e84d6ffadec45/docs/AAP_V1.2.2.md#L145-L172) explicitly requires nonempty evidence for each VERIFIED claim. Preserve both revisions and [the unresolved thread](https://github.com/vitrixLab/trade/pull/87#discussion_r4956521075). A13 and the specification owner should reconcile the draft, validation cases, adoption decision and effective date separately. No conformance or approval finding here.

## A14-N and A14-L · Publisher images and credits

**Reproduced a publication mismatch.** [The reading pilot](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/frontend/finance-reading-pilot.md#L13-L18) specifies placeholders until reuse approval. [Image delivery](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/frontend/image-delivery.md#L5-L21) describes active QA transformations and pending rights. [Terms](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/terms/page.tsx#L43-L51) name publishers and Unsplash. The [feed](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/api/news/route.ts#L11-L22) and [image selector](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/lib/news-photo.ts#L6-L26) issue photo references based on supported hosts. I found no permission decision in this path. In the mock run **9 of 9 publishers** returned a photo path and HTTP 200 for the [preview route](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/api/news-photo/%5Bsource%5D/%5Bid%5D/%5Bfile%5D/route.ts#L13-L50). All derivatives were 160×90 JPEGs with private 900-second caching. One additional BBC item on a disallowed image host had no photo path. All nine normal items retained the source, URL, date, title and summary. **Zero retained the supplied author or media credit.** These were synthetic records. No conclusion about an actual publisher's terms follows.

To reproduce in a separate temporary directory with the locked TypeScript 5.9.3, Sharp 0.35.6 and fast-xml-parser 5.12.1 packages, set SOURCE to the absolute QA frontend directory and NODE_PATH to the installed dependency directory. Run this CommonJS probe with Node 22.23.4. The working directory must be empty for the disposable local key. Discard the temporary fixture afterward. No network fallback is provided.

```js
const fs=require("node:fs"),path=require("node:path"),ts=require("typescript"),Module=require("module"),sharp=require("sharp");
const root=process.env.SOURCE;
fs.writeFileSync(".news-photo-key",require("node:crypto").randomBytes(32),{flag:"wx"});
const resolve=Module._resolveFilename;
Module._resolveFilename=function(id,...args){return resolve.call(this,id.startsWith("@/")?path.join(root,id.slice(2)):id,...args)};
require.extensions[".ts"]=(m,name)=>m._compile(ts.transpileModule(fs.readFileSync(name,"utf8"),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText,name);
const lib=require("@/lib/headlines.ts"),feed=require("@/app/api/news/route.ts"),photo=require("@/app/api/news-photo/[source]/[id]/[file]/route.ts");
const domains=["ichef.bbci.co.uk","image.cnbcfm.com","images.mktw.net","images.ft.com","i.guim.co.uk","assets.bwbx.io","static01.nyt.com","fortune.com","media.npr.org"];
const media=domains.map(domain=>"https://"+domain+"/img-assets/a.jpg");
let originals=0;
(async()=>{
 const fixture=await sharp({create:{width:650,height:400,channels:3,background:"white"}}).jpeg().toBuffer();
 global.fetch=async url=>{
  if(media.includes(url)){originals++;return new Response(fixture,{headers:{"content-type":"image/jpeg"}})}
  const i=lib.outlets.findIndex(x=>x[1]===url);if(i<0)throw Error('unknown fixture');
  const item=(id,src)=>"<item><title>Test "+id+"</title><link>https://"+lib.outlets[i][2]+"/"+id+"</link><pubDate>Sat, 26 Dec 2026 12:00:00 GMT</pubDate><description>Test summary</description><author>Synthetic author</author><media:credit>Synthetic credit</media:credit><media:content type=\"image/jpeg\" url=\""+src+"\"/></item>";
  return new Response("<rss><channel>"+item("ok",media[i])+(i===0?item("bad","https://example.invalid/file.jpg"):"")+"</channel></rss>");
 };
 const f=await feed.GET(),data=await f.json();
 const ok=data.stories.filter(s=>s.title==='Test ok');
 console.log('feed',f.status,f.headers.get('cache-control'),'configured',lib.outlets.length,'available',data.available,'stories',ok.length,'photo paths',ok.filter(s=>s.photoPath).length,'credit/author retained',ok.filter(s=>JSON.stringify(s).includes('Synthetic')).length,'bad path',!!data.stories.find(s=>s.title==='Test bad')?.photoPath);
 console.log('fields',Object.keys(ok[0]).sort().join(','));
 let passed=0;
 for(const s of ok){
 const [, , ,source,id]=s.photoPath.split("/");
 const file="preview.jpg",r=await photo.GET(new Request("https://fixture.invalid"+s.photoPath+"/"+file),{params:Promise.resolve({source,id,file})});
 const bytes=Buffer.from(await r.arrayBuffer());
 if(r.status===200){const d=await sharp(bytes).metadata(); if(d.width===160&&d.height===90&&d.format==='jpeg'&&r.headers.get("cache-control")==="private, max-age=900") passed++;}
 }
 console.log('photo 200/160x90/private 900',passed,'mock originals',originals);
})().catch(e=>{console.error(e.message);process.exitCode=1});
```

[Cards](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/news-feed.tsx#L114-L127) link to local summaries. [Story details](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/news/%5Bid%5D/story.tsx#L24-L41) show publisher, UTC time and the original link. [Fallback labeling](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/news-image.tsx#L56-L72) excludes menus and sits in an aria-hidden frame. Check nonvisual and menu disclosure against the Terms promise. Browser accessibility, layout, transfer cost, real publisher availability and earlier #103 preview results were not retested. Preserve [the earlier #53 observations](https://github.com/vitrixLab/trade/issues/53#issuecomment-7807909724) at their historical revision.

For each [configured outlet](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/lib/headlines.ts#L6-L16), record editorial links, headline, excerpt, photo, transformation, caching, territory, expiry, credit, withdrawal and reviewer separately. Until confirmed, use the documented fallback for unapproved media. Recheck missing, expired and withdrawn permissions including cached copies. Route [#94](https://github.com/vitrixLab/trade/issues/94) and [#101](https://github.com/vitrixLab/trade/issues/101) here. Keep [#104](https://github.com/vitrixLab/trade/issues/104) affiliate proposals separate from editorial permission. No outreach or licensing assessment.

**Local photography.** Hash the six JPEGs in [media](https://github.com/vitrixLab/trade/tree/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/media) and compare by slug with [photo-versions.json](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/lib/photo-versions.json). All six SHA-256 values matched and the dictionary equalled the [#101 inventory](https://github.com/vitrixLab/trade/blob/a75fd7aa2bf57e4a4424faeb0ed2c1a1607afd12/frontend/lib/photo-versions.json). The [older post list](https://github.com/vitrixLab/trade/blob/f6327a062edb3c146fa6b870f3cf0ec0391868f1/frontend/lib/posts.ts#L1-L55) retains six Unsplash URLs. The [current list](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/lib/posts.ts#L1-L55) retains descriptive alt text. Keep the original asset URL, credit, permission scope and acquisition evidence together. Matching bytes alone cannot establish releases or rights.

## A14-P · Publication inventory

[The Research+ guide](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/frontend/finance-research-pilot.md#L23-L29) describes three Federal Reserve examples. Combine the [three hardcoded IDs](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/finance-research-plus/fixtures.ts#L23-L45) with [publications.json](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/finance-research-plus/publications.json) and deduplicate by ID as the fixture does. The JSON adds 12 distinct IDs and 12 distinct HTTPS URLs across nine other institutions. **15 articles, 10 institutions** have [policy entries](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/finance-research-plus/institutions.ts#L9-L20) used by [Terms](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/terms/page.tsx#L33-L42). The JSON contains no author field. The mapping substitutes the institution for all 12. [Detail pages](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/finance-research-plus/articles/%5Bid%5D/page.tsx#L33-L45) distinguish the publisher and original link from AI-assisted interpretation pending human review. Update the guide and check named authors, source versions, accuracy, permission and editorial decisions per item under [#105](https://github.com/vitrixLab/trade/issues/105). No external links or provider approvals were verified.

[Member publication](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/docs/frontend/member-publishing.md#L7-L20) uses a separate manual review process. The [community byline](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/blog/community/%5Bid%5D/page.tsx#L30-L37) is generic. The [public detail API](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/backend/app/api/v1/endpoints/blog.py#L13-L36) returns title and body for published rows. The list also exposes the submission ID and excerpt. Clarify the scope of “title and body only” and retain publication permission and chosen credit privately. A09 covers entitlement and visibility. External editorial logs and individual approvals remain unverified.

## Handoff

The captured assignee is vitrixLab on 50 rows. Both #42 comments lack an assignee. [#66](https://github.com/vitrixLab/trade/pull/66) and [#70](https://github.com/vitrixLab/trade/pull/70) have no captured checkboxes and are represented through T004 and T008. The captured heads for #48, #65, #66, #70 and #87 each returned 1 from `git merge-base --is-ancestor <head> a0b0e0d3e04f76ac087cd5fd41772d8051531de0`. Shared behavior requires separate inspection. [#135](https://github.com/vitrixLab/trade/issues/135) should confirm accountable owners and backups for setup, documentation, deployment, editorial rights and the specification. All remain unconfirmed. Proposed review on 28 December 2026. Request A16 reproduction and A17 independent claim review. Neither role is an appointment. Local evidence is unpublished. No human approval.

```json
{
  "schema_version": "1.2.2",
  "namespace": "vitrixLab/trade",
  "id": "QA-TRACE-A14-20261227",
  "title": "Documentation and attribution audit",
  "description": "Offline comparison of setup, source credit, publication and documentation against QA v2 and captured PR heads.",
  "type": "audit",
  "lifecycle_status": "DRAFT",
  "claim_status": "UNVERIFIED",
  "revision": "6308ab21a3982bd859aa91b75ea820c349a5f285",
  "source": {
    "reference": "https://github.com/vitrixLab/trade/issues/135",
    "authority": "ORIGINATING",
    "persistence_class": "P3",
    "revision": "a0b0e0d3e04f76ac087cd5fd41772d8051531de0"
  },
  "relationships": [
    {"type":"derives_from","target_id":"QA-TRACE-SWARM-20261226"},
    {"type":"references","target_id":"TRADE-132-T004"},
    {"type":"references","target_id":"TRADE-132-T008"}
  ],
  "conformance_level": "L1",
  "updated_at": "2026-12-27T16:43:01Z"
}
```

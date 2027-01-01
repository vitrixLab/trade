# A07 | Navigation and workflow audit

26 December 2026, 06:00 UTC · OpenAI Codex, GPT-6 · Local working evidence for [#135](https://github.com/vitrixLab/trade/issues/135) TR-05 and TR-06

[Route matrix](route-matrix.csv) maps all 13 retained occurrences in [batch 1](../../batch1/occurrences.csv). Seven belong to [#121](https://github.com/vitrixLab/trade/issues/121) and six to [#124](https://github.com/vitrixLab/trade/issues/124). All remain unchecked and unverified for delivery. No additions or removals in this slice. The first seven identifiers are local proposals. NAV-01 through NAV-06 are issue labels. Related work overlaps across issues, so 13 source criteria do not establish 13 independent fixes.

The [QA revision](https://github.com/vitrixLab/trade/commit/6308ab21a3982bd859aa91b75ea820c349a5f285) on `qa/fe-localhost-eye-test-v2` and [trace checkout](https://github.com/vitrixLab/trade/commit/a0b0e0d3e04f76ac087cd5fd41772d8051531de0) share frontend tree `2405f0f87ed0622671cdda8e0eb13036fb6433ca`. Frontend status was clean. [#122](https://github.com/vitrixLab/trade/pull/122), [#123](https://github.com/vitrixLab/trade/pull/123), [#125](https://github.com/vitrixLab/trade/pull/125) and [#126](https://github.com/vitrixLab/trade/pull/126) are merged context from [batch 1](../../batch1/a02/prs.csv). Their historical checks do not establish current behavior.

## Priority evidence gaps

1. **Private draft recovery.** [Session refresh](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/session-refresh.tsx#L12-L26) reloads private routes on broadcast or expiry. The [private decision form](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/app/workspaces/%5Bworkspace_id%5D/reviews/decision-form.tsx#L62-L91) holds unsent text in component state. Loss on reload is a risk. No cross-account exposure was demonstrated. The [second-tab test](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/e2e/journeys.spec.ts#L27-L44) exercises the public simulation. Use isolated seeded reviewers, leave a reason unsent, expire or switch the session, then check both users separately.
2. **History assertions.** The [page-two matrix](https://github.com/vitrixLab/trade/blob/6308ab21a3982bd859aa91b75ea820c349a5f285/frontend/e2e/micro-navigation.spec.ts#L3-L40) covers both lists with and without Skip at two widths. Forward asserts only the heading. Its final focus check follows a separate return link. Enable the finance pilot and check Forward independently. Capture skips explicitly.
3. **Membership and return paths.** Test the rendered Overview with zero, one and multiple memberships, then repeat login and setup for all four task families. Include a revoked queue. An accepted return path cannot establish authorization.

Batch 1 records vitrixLab as assignee. Accountable owner and backup await confirmation under TR-02. Route private isolation to A05, device checks to A08 and publishing to A09. A16 should reproduce against the same SHA before A17 reviews any amendment. Review target 27 December 2026, proposed. Browser results belong to the coordinator's separate run. No delivery or independent sign-off claimed.

## Local checks

Windows PowerShell with Node v22.23.4 ran the following 18 assertions against the actual frontend helpers. All passed at 05:59 UTC. Node warned about module type detection. The hook resolves extensionless TypeScript imports. No browser, service, account or remote action was used by A07. Run from the QA checkout root.

```powershell
Set-Location frontend
@'
import {registerHooks} from 'node:module';
import {existsSync} from 'node:fs';
import {strict as assert} from 'node:assert';
registerHooks({resolve(s,c,next){if(s.startsWith('./') && existsSync(new URL(s+'.ts', c.parentURL))) s+='.ts';return next(s,c)}});
const {reviewEntry,returnPath}=await import('./lib/access.ts');
const {marketQuery}=await import('./lib/market-return.ts');
const member={role:'user'}, id='12345678-1234-1234-1234-123456789abc', q='/workspaces/'+id+'/reviews';
assert.equal(reviewEntry({role:'public'}),null);
for(const [options,href] of [[{needsSetup:true},'/account'],[{workspaceIds:[]},'/account#workspaces'],[{workspaceIds:[id]},q+'?status=pending'],[{workspaceIds:[id,'other']},'/account#workspaces']]) assert.equal(reviewEntry({...member,...options}).href,href);
for (const p of ['/dashboard/sample','/blog/write','/research#journal-title',q+'?status=decided',q+'?status=pending']) assert.equal(returnPath(p),p);
for (const p of ['//example.org','/dashboard/..','/blog/write?next=x',['/dashboard'],q+'?status=decided&next=x',q+'?status=all','/workspaces/../reviews']) assert.equal(returnPath(p),'/account');
assert.equal(marketQuery({q:['x','y'],sort:'volume',next:'x',page:'7',view:'up',saved:'1'}),'?saved=1&view=up&sort=volume&page=7');
console.log('PASS 5 entry + 5 resume + 7 fallback + 1 query');
'@ | node --experimental-strip-types --input-type=module
```

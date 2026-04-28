# Graph Report - DuoAPI  (2026-04-28)

## Corpus Check
- 55 files · ~12,957 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 142 nodes · 142 edges · 8 communities detected
- Extraction: 82% EXTRACTED · 18% INFERRED · 0% AMBIGUOUS · INFERRED: 26 edges (avg confidence: 0.8)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- [[_COMMUNITY_Community 0|Community 0]]
- [[_COMMUNITY_Community 1|Community 1]]
- [[_COMMUNITY_Community 2|Community 2]]
- [[_COMMUNITY_Community 3|Community 3]]
- [[_COMMUNITY_Community 4|Community 4]]
- [[_COMMUNITY_Community 6|Community 6]]
- [[_COMMUNITY_Community 7|Community 7]]
- [[_COMMUNITY_Community 10|Community 10]]

## God Nodes (most connected - your core abstractions)
1. `GET()` - 9 edges
2. `buildUsersGroupsXls()` - 9 edges
3. `processOnce()` - 8 edges
4. `duoChildAdminRequest()` - 6 edges
5. `duoAdminRequest()` - 6 edges
6. `duoRequestWithCredentials()` - 5 edges
7. `main()` - 4 edges
8. `getDuoProvider()` - 4 edges
9. `runRemediation()` - 4 edges
10. `runSync()` - 4 edges

## Surprising Connections (you probably didn't know these)
- `GET()` --calls--> `parseUsersGroupsExportScope()`  [INFERRED]
  src\app\api\export\users-groups\route.ts → src\lib\users-groups-export.ts
- `GET()` --calls--> `getUsersGroupsInventory()`  [INFERRED]
  src\app\api\export\users-groups\route.ts → src\lib\users-groups.ts
- `GET()` --calls--> `buildUsersGroupsXls()`  [INFERRED]
  src\app\api\export\users-groups\route.ts → src\lib\users-groups-export.ts
- `GET()` --calls--> `buildUsersGroupsExportFilename()`  [INFERRED]
  src\app\api\export\users-groups\route.ts → src\lib\users-groups-export.ts
- `claimNextJob()` --calls--> `processOnce()`  [INFERRED]
  src\lib\queue.ts → src\scripts\worker.ts

## Communities

### Community 0 - "Community 0"
Cohesion: 0.2
Nodes (14): accountUsersSheet(), buildUsersGroupsExportFilename(), buildUsersGroupsXls(), cellXml(), findAccount(), findGroup(), groupUsersSheet(), parentGroupsSheet() (+6 more)

### Community 1 - "Community 1"
Cohesion: 0.13
Nodes (9): getExceptions(), computeEffectiveStatus(), getMockSnapshot(), ExceptionsPage(), GET(), persistSnapshot(), runSync(), main() (+1 more)

### Community 2 - "Community 2"
Cohesion: 0.19
Nodes (9): claimNextJob(), completeJob(), enqueueJob(), failJob(), parseJobPayload(), POST(), main(), main() (+1 more)

### Community 3 - "Community 3"
Cohesion: 0.31
Nodes (9): buildAuthHeader(), duoAccountsRequest(), duoAdminRequest(), duoChildAdminRequest(), duoRequestWithCredentials(), listUsers(), modifyGroupStatus(), modifyUserStatus() (+1 more)

### Community 4 - "Community 4"
Cohesion: 0.18
Nodes (6): getAccountsWithUsers(), getAuditLog(), getSyncRuns(), AccountsPage(), AuditPage(), RunsPage()

### Community 6 - "Community 6"
Cohesion: 0.4
Nodes (4): createLiveDuoProvider(), getDuoProvider(), applyGroupStatus(), runRemediation()

### Community 7 - "Community 7"
Cohesion: 0.4
Nodes (2): UsersGroupsPage(), getUsersGroupsInventory()

### Community 10 - "Community 10"
Cohesion: 1.0
Nodes (2): getEnv(), requireEnv()

## Knowledge Gaps
- **Thin community `Community 7`** (5 nodes): `UsersGroupsPage()`, `page.tsx`, `users-groups.ts`, `getUsersGroupsInventory()`, `normalizeUser()`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.
- **Thin community `Community 10`** (3 nodes): `getEnv()`, `requireEnv()`, `env.ts`
  Too small to be a meaningful cluster - may be noise or needs more connections extracted.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `GET()` connect `Community 1` to `Community 0`, `Community 7`?**
  _High betweenness centrality (0.231) - this node is a cross-community bridge._
- **Why does `runSync()` connect `Community 1` to `Community 2`, `Community 6`?**
  _High betweenness centrality (0.175) - this node is a cross-community bridge._
- **Are the 7 inferred relationships involving `GET()` (e.g. with `main()` and `getExceptions()`) actually correct?**
  _`GET()` has 7 INFERRED edges - model-reasoned connections that need verification._
- **Are the 6 inferred relationships involving `processOnce()` (e.g. with `claimNextJob()` and `parseJobPayload()`) actually correct?**
  _`processOnce()` has 6 INFERRED edges - model-reasoned connections that need verification._
- **Should `Community 1` be split into smaller, more focused modules?**
  _Cohesion score 0.13 - nodes in this community are weakly interconnected._
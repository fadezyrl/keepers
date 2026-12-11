# P3 — Security & Privacy Review

**Date:** 2026-12-11  
**Scope:** Adventure Intelligence local implementation

## Findings

| Area | Assessment |
|------|------------|
| Auth on all `/adventure/*` | Server `authenticate` + `requireApprovedMember` |
| Permission checks | `requirePermission` / `assertPermission` per action |
| Live location ACL | Trip participant or manager only; opt-in sharing flag |
| Admin convoy monitor | Session metadata only — **no coordinates listed** |
| Scouting verification | UI/API flag `isOfficialSafetyFact` only when `verified` |
| Offline packs | Reject `mapTiles` payloads server-side |
| GPS ingest | Accuracy / teleport / rate limits |
| Recovery disclaimer | Required before create; copy states not emergency service |
| Secrets | No map keys in JS; Android placeholder from env |
| Logging | Audit for route/pack/scout/recovery/convoy admin actions; avoid logging raw coords in audit metadata where possible |

## Retention (needs client approval)

| Data | Proposed |
|------|----------|
| `convoy_location_samples` | Short retention (e.g. 24–72h) + purge job — **not automated in this session** |
| Active participant last location | Cleared on leave/end/sharing off |
| GPS recordings | Owned by member; soft-delete on discard |

## Residual risks

1. Map key misconfiguration → blank tiles (not a data leak)  
2. Without purge job, sample table can grow  
3. Staging/`030` not applied — production risk if someone deploys code before migrate  
4. Background location not implemented — document clearly to avoid false marketing claims  

## Verdict

Local implementation follows opt-in location, server ACL, and verification labeling. **Not production-cleared** until staging migrate + key provisioning + retention job.

# P3 — Migration 030 & Rollback

**File:** `keepers-admin-portal/backend/migrations/030_adventure_intelligence.sql`  
**Apply remotely:** **Do not** without client-confirmed staging/production approval.

## Apply (authorized environments only)

```bash
cd keepers-admin-portal/backend
# Ensure DATABASE_URL points at the intended non-production DB
npm run migrate
```

Verify `schema_migrations` contains `030_adventure_intelligence.sql` and tables exist.

## What it adds

- Permissions `adventure.*` + role grants
- Tables: `adventure_routes`, `gps_recordings`, `scouting_reports`, `offline_adventure_packs`, `convoy_live_sessions`, `convoy_live_participants`, `convoy_location_samples`, `recovery_requests`, `recovery_request_events`
- RLS policies (defense-in-depth)

## Rollback (manual, destructive)

Only with explicit data-retention approval:

1. Drop policies listed in migration footer comments  
2. `DROP TABLE` child tables first (`recovery_request_events`, `convoy_location_samples`, …) then parents  
3. Delete `role_permissions` / `permissions` where `code LIKE 'adventure.%'`  
4. Remove migration history row for `030` only if your ops policy allows  

**Do not** drop P2 tables or alter progression data.

## Idempotency

Uses `IF NOT EXISTS` / `ON CONFLICT DO NOTHING` where practical; safe to re-run for additive objects.

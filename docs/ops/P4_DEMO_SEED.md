# P4 Demo Seed (client demonstration content)

**Script:** `keepers-admin-portal/backend/scripts/seed-p4-demo-content.js`  
**npm:** `npm run seed:p4-demo` (from backend folder)

## What it creates

All rows are prefixed **`[DEMO]`**:

- 3 reward catalogue items  
- 1 published marketplace listing (requires an admin member)  
- 1 community announcement post  
- 1 published Academy quiz (3 questions) on the first Academy manual  

Passport stamp **definitions** come from migration `031` (not invented customer stamps).

## Safety

| Guard | Behavior |
|-------|----------|
| `ALLOW_DEMO_SEED=1` | Required |
| Production `NODE_ENV` / `KEEPERS_ENV` | Refused |
| Remote/shared Supabase-looking `DATABASE_URL` | Refused unless `ALLOW_DEMO_SEED_ON_SHARED=1` |
| Migrations | Does **not** migrate; requires 031 tables |

## Example (owner-approved non-prod DB only)

```bash
cd keepers-admin-portal/backend
# After 029→030→031 on the target demo DB:
ALLOW_DEMO_SEED=1 ALLOW_DEMO_SEED_ON_SHARED=1 npm run seed:p4-demo
```

Never present `[DEMO]` rows as real customer activity. Never run against production.

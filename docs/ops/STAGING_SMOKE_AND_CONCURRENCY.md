# Staging Smoke Tests A–H & Capacity Concurrency

**Prerequisite:** Confirmed staging stack per `STAGING_ENVIRONMENT_ESTABLISHMENT.md`  
**Migration:** Prefer `029` applied on staging before Garage/registration/sponsor write smokes  
**Accounts:** Disposable staging users only  
**Production:** Do not run these against production

---

## Preconditions checklist

- [ ] Staging API health OK  
- [ ] Staging Admin login OK  
- [ ] Staging mobile debug build points at staging API (see establishment §5)  
- [ ] At least 2 member accounts + 1 admin on staging  
- [ ] One controlled test adventure with known `max_participants` (e.g. 2)  
- [ ] Evidence log: timestamps, user IDs (staging only), HTTP codes — no secrets  

---

## Smoke A — Garage CRUD

1. Member A creates a vehicle (photo optional).  
2. Open Garage — vehicle listed.  
3. Edit color/notes/drive type — save.  
4. Relaunch / refetch — persistence confirmed.  
5. Member B must **not** see Member A’s vehicle (ownership isolation).  

**Pass:** CRUD persists; cross-user isolation holds.

---

## Smoke B — Adventure registration

1. Open test adventure as Member A.  
2. Select vehicle; enter passengers/pets/camping.  
3. Confirm safety + emergency requirements.  
4. Register successfully.  

**Pass:** Registration row includes vehicle/options; `safety_accepted_at` set.

---

## Smoke C — Duplicate registration

1. Member A attempts to register again on the same adventure.  

**Pass:** Rejected with `ALREADY_REGISTERED` (or equivalent); single registration row remains.

---

## Smoke D — Capacity & waitlist

1. Set adventure capacity to a small N (e.g. 2) on staging admin.  
2. Fill confirmed seats with distinct members.  
3. Next registrant enters waitlist (or receives `TRIP_FULL` per product rules).  

**Pass:** Confirmed count never exceeds capacity; waitlist behavior matches API rules.

---

## Smoke E — Admin notification

1. Staging admin sends notification targeting Member A only.  
2. Member A receives in-app (and push if staging FCM configured).  
3. Member B does **not** receive it.  

**Pass:** Correct recipient; unauthorized admin without `notifications.manage` cannot send.

---

## Smoke F — Sponsor update

1. Admin updates sponsor description/placement.  
2. Mobile Sponsors / home sponsor surface reflects change after refresh.  

**Pass:** Staging mobile shows new copy (requires `029` columns).

---

## Smoke G — Homepage preferences

1. Member A updates homepage preferences.  
2. Home / Discover reflects toggles (e.g. `showFeatured`).  

**Pass:** `PATCH /members/me` persists; UI respects prefs.

---

## Smoke H — Protected self-update

1. Member A attempts to change role / level / membership number / completed trips via self-update API or UI.  

**Pass:** Fields ignored or rejected; DB values unchanged.

---

## Regression checks (same staging session)

| Check | Pass criteria |
|-------|---------------|
| Existing trip list/detail | Still loads |
| Chat send (staging room) | Message delivers |
| Academy lesson open | Media signing works if configured |
| 21-level progression | Unchanged (`[3,6,15]`, 21 levels) |
| Ranger / Pre-Ranger labels | Unchanged terminology |
| Admin authorization | Non-admin cannot access admin routes |

---

## Controlled concurrency test

**Goal:** Prove no duplicate registration and no capacity overrun under parallel joins.  
**Not:** Destructive load / soak / DDoS.

### Setup

1. Staging adventure with `max_participants = 1` (or 2) and empty confirmed seats.  
2. Two (or N+1) staging accounts with valid tokens.  
3. Optional: adventure requires safety flags — include them in every payload.

### Execute (example PowerShell — staging host only)

```powershell
# Replace STAGING_API, tokens, tripId — never production
$api = "https://YOUR-STAGING-API-HOST/api"
$tripId = "STAGING_TRIP_UUID"
$bodies = @(
  @{ token = $env:STAGING_TOKEN_A; payload = '{"vehicleId":"...","passengersCount":0,"petsCount":0,"campingMode":"none","safetyAccepted":true,"emergencyConfirmed":true}' },
  @{ token = $env:STAGING_TOKEN_B; payload = '{"vehicleId":"...","passengersCount":0,"petsCount":0,"campingMode":"none","safetyAccepted":true,"emergencyConfirmed":true}' }
)

$jobs = $bodies | ForEach-Object {
  Start-Job -ScriptBlock {
    param($api,$tripId,$token,$payload)
    Invoke-WebRequest -Method POST -Uri "$api/trips/$tripId/join" `
      -Headers @{ Authorization = "Bearer $token"; "Content-Type" = "application/json" } `
      -Body $payload
  } -ArgumentList $api,$tripId,$_.token,$_.payload
}
$jobs | Wait-Job | Receive-Job
```

### Verify

1. At most `max_participants` **confirmed** registrations.  
2. No two rows for the same `user_id` + `trip_id`.  
3. Extra attempts → waitlist or `TRIP_FULL` / `ALREADY_REGISTERED` as designed.  
4. SQL consistency on staging:

```sql
SELECT user_id, status, count(*)
FROM trip_registrations
WHERE trip_id = 'STAGING_TRIP_UUID' AND deleted_at IS NULL
GROUP BY 1, 2;
```

**Pass:** Capacity respected; no duplicates; DB consistent after parallel requests.

---

## Evidence to attach

| Artifact | Required |
|----------|----------|
| Staging API / Admin / Supabase ref | Yes |
| Health JSON (no secrets) | Yes |
| Smoke A–H pass/fail table with timestamps | Yes |
| Concurrency result summary | Yes |
| Confirm production untouched | Yes |

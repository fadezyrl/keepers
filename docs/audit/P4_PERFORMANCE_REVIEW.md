# P4 — Performance Review

**Date:** 2026-12-11  
**Scope:** Community Ecosystem read/write paths (local code review — no load test executed)

---

## 1. Community feed (`listFeed`)

**File:** `communityService.js`

| Aspect | Design |
|--------|--------|
| Pagination | Keyset cursor: `published_at DESC, id DESC` with tuple compare `(published_at, id) < ($ts, $id)` |
| Page size | Default 20, max 50 |
| Primary index | `idx_community_posts_feed` on `(status, published_at DESC, id DESC)` partial `WHERE deleted_at IS NULL AND status = 'published'` |
| N+1 mitigation | Batch load media via `post_id = ANY($1)`; batch reactions/bookmarks for page IDs |

**Characteristics:** Suitable for moderate feed volume without Redis. Deep pagination remains stable (keyset vs OFFSET). Hot authors use `idx_community_posts_author`.

**Not done:** Feed fan-out (“following only”) index — current feed is global published timeline, not per-follow graph.

---

## 2. Comments

- Index: `idx_community_comments_post` on `(post_id, created_at ASC)` with partial visible rows.  
- Listing loads comments per post on detail view — acceptable for typical thread sizes; very large threads may need cursor pagination (not implemented).

---

## 3. Reactions & bookmarks

- Reaction lookup per feed page: single query with `post_id = ANY(...)`.  
- Toggle uses transaction with count denormalization on `community_posts` — avoids `COUNT(*)` on every feed read at cost of write amplification (acceptable for social scale target).

---

## 4. Passport & rewards reads

- `idx_member_passport_stamps_user` — user stamp history.  
- `idx_loyalty_ledger_user` — ledger history.  
- Passport aggregation queries definitions + stamps — low cardinality seed data.

---

## 5. Marketplace

- `idx_marketplace_listings_published` — browse published listings.  
- Cart is per-user small set; order create runs in `withTransaction` with inventory updates — row-level locking depends on Postgres default; high contention on single listing not load-tested.

---

## 6. Caching & Redis

| Item | Status |
|------|--------|
| Redis for feed | **Not added** |
| Redis for marketplace | **Not added** |
| Existing Redis (`presenceStore.js`) | **Unchanged** — chat presence only; optional `REDIS_URL` |

P4 intentionally avoids new cache layers; performance relies on SQL indexes and bounded `LIMIT`.

---

## 7. Rate limiting

Community post and report endpoints use `express-rate-limit` (30 / 15 min window on posts) — protects write path from abuse; not a substitute for CDN on media URLs.

---

## 8. Mobile

- Feed screen requests cursor pages via `listCommunityFeedRequest` — infinite scroll + pull-to-refresh in `CommunityFeedScreen`.  
- Images use `communityAssetUrl` / `RemoteImage` — feed thumbs prefer `thumbUrl` when present.  
- Composer compresses media (`prepareMediaForUpload`) before upload; XHR progress + cancel abort; max 12 attachments.  
- Seller listing editor uploads photos serially to gallery bucket (same validation path).

---

## 9. Risks & follow-ups

| Risk | Mitigation idea |
|------|-----------------|
| Global feed at high volume | Add category/following filters + indexes; consider materialized counters audit |
| Denormalized counts drift | Periodic reconcile job (not implemented) |
| Large `media[]` on create | Cap 12 items in service — good |
| Payment webhook burst | N/A until provider live |

---

## 10. Load testing

**Not performed** in this documentation pass. Before production traffic, run staged k6/Artillery on `GET /community/feed` and `POST /community/posts` with realistic payload sizes.

---

*End of P4 performance review.*
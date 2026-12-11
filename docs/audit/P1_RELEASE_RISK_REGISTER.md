# P1 Release Risk Register

**Date:** 2026-12-10  
**Supersedes for P1 exit:** consolidates `P1.1_RELEASE_RISK_REGISTER.md`  
**Scope:** Confirmed residual risks. No production systems accessed.

| Severity | Critical / High / Medium / Low / Info |
| Status | Fixed / Accepted / Unresolved / Deferred |

---

### R1 — Admin JWT in localStorage
- **Severity:** High | **Status:** Accepted (P1.1a)
- **Impact:** XSS can steal admin Bearer token.
- **Mitigation:** CSP + headers; `/auth/me`; logout clears storage.
- **Owner:** Product / Eng (future BFF)
- **Blocks:** None for CONDITIONAL API/Admin GO

### R2 — Chat attachment MIME validation
- **Severity:** Low | **Status:** Fixed
- **Impact:** Was declared-MIME only; now magic-byte validated.
- **Mitigation:** `validateChatUploadBuffer`; sniffed MIME stored.
- **Owner:** Engineering
- **Blocks:** None

### R3 — Content upload validation
- **Severity:** Low | **Status:** Fixed
- **Impact:** Spoofed content uploads / SVG XSS surface reduced.
- **Mitigation:** `validateUploadBuffer`; SVG rejected.
- **Owner:** Engineering
- **Blocks:** None

### R4 — IP rate limits / trust proxy = 1
- **Severity:** Medium | **Status:** Accepted
- **Impact:** Shared NAT throttling; spoof risk if extra untrusted proxies.
- **Mitigation:** Login + auth route limiters; Render single-hop assumption.
- **Owner:** Ops + Eng
- **Blocks:** Verify on deploy only

### R5 — Academy signed media URL model + prod secret
- **Severity:** Low (design) / Critical ops if secret missing
- **Status:** Code Fixed; Render confirmation Unresolved
- **Impact:** Possession of HMAC URL until expiry; missing secrets → 503 fail-closed.
- **Mitigation:** Dedicated → REVALIDATE → prod throw; health flag `academyMediaSigningConfigured`; boot warn in production.
- **Owner:** Client (Render) / Eng (code)
- **Blocks:** Full production; reliable prod Academy media

### R6 — CSP unsafe-inline / unsafe-eval
- **Severity:** Low–Medium | **Status:** Accepted (P1.1a)
- **Impact:** Weaker XSS containment on admin.
- **Mitigation:** Remaining CSP directives + security headers.
- **Owner:** Eng (future nonces)
- **Blocks:** None this phase

### R7 — Keychain platform verification
- **Severity:** High (iOS) / Medium (Android device smoke)
- **Status:** Android APK build verified locally; iOS Deferred; device smoke Unresolved
- **Impact:** Missing native module → empty session (no plaintext fallback persist).
- **Owner:** Eng (Android device) / User Mac (iOS)
- **Blocks:** iOS, TestFlight, full GO

### R8 — Android version identity mismatch
- **Severity:** Medium | **Status:** Unresolved
- **Impact:** About screen / CI vs binary version disagree (1.0.0 / 1.0.2 / 1.0.4).
- **Mitigation:** Documented; versions not changed without client decision.
- **Owner:** Client → Eng
- **Blocks:** Android store; full GO identity gate

### R9 — Backup / PITR / restore evidence
- **Severity:** Medium (ops) | **Status:** Unresolved
- **Impact:** Recovery readiness unproven.
- **Mitigation:** Ops runbook with owners and evidence fields.
- **Owner:** Client ops
- **Blocks:** Full production GO (ops)

### R10 — Staging / production deploy not executed
- **Severity:** Critical for “shipped” claims | **Status:** Unresolved
- **Impact:** Local green ≠ deployed behavior.
- **Mitigation:** Deployment order + smoke plan documented; no credentials in agent env.
- **Owner:** Client + Eng
- **Blocks:** Production GO; staging verification

---

## Summary

| Fixed in code | R2, R3 (+ Academy/health observability) |
| Accepted residuals | R1, R4, R6 |
| Client / Mac blockers | R5 ops, R7 iOS, R8, R9, R10 |

# Backend Audit Report (Updated)

## Status Summary

- Fixed: runtime mismatch and multiple reliability/performance issues in notification pipeline.
- Improved: trigger-level fault tolerance and review-owner lookup path.
- Remaining: one SSR/framework deployment edge case may still require one-time function recreation.

## Fixed Issues

### 1. Deployment Runtime Mismatch (Fixed)

- **Error**: `must use the same runtime as the source_token`
- **Root cause**: Function runtime mismatch between deployed framework function token and local config.
- **Fix applied**:
  - `firebase.json` runtime changed to `nodejs20`
  - `functions/package.json` engines changed to `node` `20`
- **Result**: Local configuration is now aligned with existing deployment runtime.

### 2. Unhandled Trigger/Dispatch Failures (Fixed)

- **Files**: `functions/src/triggers/*.ts`, `functions/src/helpers/index.ts`
- **Issue**: Failures in downstream notification steps could bubble up and fail whole function executions.
- **Fix applied**: Added protective `try/catch` blocks in all notification-related triggers and in dispatch flow with targeted error logs.
- **Result**: Better resilience, fewer unnecessary retries, reduced operational noise.

### 3. Redundant Notification User Reads (Improved)

- **Files**: `functions/src/helpers/index.ts`, `functions/src/helpers/preferences.ts`
- **Issue**: Multiple separate reads for user preferences/email/locale during one dispatch.
- **Fix applied**: Added user-doc-based helper functions and reused a single fetched user doc in `dispatchNotification`.
- **Result**: Fewer Firestore reads per dispatch path and lower latency/cost.

### 4. Duplicate Locale Logic (Fixed)

- **Files**: `functions/src/helpers/notifications.ts`, `functions/src/helpers/preferences.ts`
- **Issue**: Locale resolution logic was duplicated.
- **Fix applied**: Consolidated locale lookup to `preferences` helper and reused it in notifications helper.
- **Result**: Less duplication, lower drift risk.

### 5. Product Review Owner Lookup Cost (Improved)

- **File**: `functions/src/triggers/reviews.ts`
- **Issue**: Product review notifications could trigger expensive full stores scan every time.
- **Fix applied**: Added fast-path owner resolution (`targetOwnerId`/`productOwnerId`/`parentDocId`/`storeId`) before fallback scan.
- **Result**: Lower average read cost and faster execution when metadata is available.

## Remaining Risks / Follow-up

### A. Framework Function Token/Runtime Drift Persists in Cloud

- **Symptom**: Same `source_token` error can still happen if Cloud metadata is stale.
- **One-time remediation**:
  1. `firebase functions:delete ssrmercadoprofamiliaapp --region=us-central1`
  2. `firebase deploy`

### B. SSR Function Ownership Model Needs Verification

- **Context**: Project uses Hosting rewrite to `ssrmercadoprofamiliaapp`.
- **Check needed**: Confirm whether function is framework-managed (generated) vs explicitly exported in `functions/src/index.ts`.
- **Why it matters**: Future deployments and runtime upgrades should follow the same ownership model to avoid drift.

## Validation Performed

- `npm run build` (in `functions`) passed.
- `npm run typecheck` (root) passed.
- `graphify update .` executed and graph report refreshed.

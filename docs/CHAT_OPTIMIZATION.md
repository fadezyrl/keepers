# Chat optimization (local-first)

WhatsApp-like UX for Keepers trip chat. Reuses existing Socket.IO protocol, `clientMessageId` dedupe, receipts, and ACL.

## Requirements

### 1. Local-first (SQLite)
- Persistent message/inbox storage via `@op-engineering/op-sqlite`
- Opening a conversation paints SQLite cache immediately (no blocking network wait)
- Newer messages sync in the background (`GET .../messages?after=`)
- Never flash a false “No messages” state while sync is in flight

### 2. Realtime (Socket.IO)
- Single shared socket (`chatSocket.ts`); auto-rejoin after reconnect
- Never treat “socket not connected yet” as a hard join failure
- Persistent offline outbox; drain on NetInfo reconnect + socket reconnect
- Stable client-generated IDs; server unique index on `(conversation_id, client_message_id)`

### 3. Performance
- `@shopify/flash-list` for message lists (New Architecture)
- Cursor pagination: `before` (older), `after` (newer catch-up)
- Media: attachment URLs keyed by attachment id + `Image.prefetch` for images
- Backend `listMessages` uses batched mapping (attachments/senders/receipts)

### 4. UX
- Chat icon → Trip chats opens without a full-screen blocking loader when possible
- Preserve order; stick-to-bottom only when near end; older pages use FlashList `maintainVisibleContentPosition`
- Optimistic send, delivery states, tap-to-retry on failed, smooth scroll

## Mobile modules

| Module | Role |
|--------|------|
| `src/chat/chatDb.ts` | SQLite open + schema |
| `src/chat/chatRepository.ts` | Inbox / messages / outbox / media meta |
| `src/chat/chatSync.ts` | Hydrate + silent sync |
| `src/chat/chatOutbox.ts` | Offline queue + drain |
| `src/chat/chatSocket.ts` | Connection lifecycle + join retries |
| `src/chat/ChatBootstrap.tsx` | Eager DB + socket + outbox watcher |

## Backend

- `GET /api/chat/conversations/:id/messages?after=&before=&limit=`
- `after` and `before` are mutually exclusive

## Native notes

- RN `0.88.1`, `newArchEnabled=true` → FlashList v2 + op-sqlite OK
- iOS `use_frameworks!` (Firebase): Podfile forces `op-sqlite` static library
- After install: rebuild native app (`pod install` / Gradle). JS-only reload is not enough.

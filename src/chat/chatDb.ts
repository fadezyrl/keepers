import {open, type DB, type SQLBatchTuple} from '@op-engineering/op-sqlite';

const DB_NAME = 'keepers_chat.sqlite';

let db: DB | null = null;
let initPromise: Promise<DB> | null = null;

const SCHEMA_STATEMENTS: SQLBatchTuple[] = [
  [
    `CREATE TABLE IF NOT EXISTS chat_meta (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    )`,
  ],
  [
    `CREATE TABLE IF NOT EXISTS chat_inbox (
      id TEXT PRIMARY KEY NOT NULL,
      payload_json TEXT NOT NULL,
      last_message_at TEXT,
      unread_count INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL
    )`,
  ],
  [
    `CREATE TABLE IF NOT EXISTS chat_conversations (
      id TEXT PRIMARY KEY NOT NULL,
      payload_json TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
  ],
  [
    `CREATE TABLE IF NOT EXISTS chat_messages (
      id TEXT PRIMARY KEY NOT NULL,
      conversation_id TEXT NOT NULL,
      client_message_id TEXT,
      created_at TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      local_status TEXT
    )`,
  ],
  [
    `CREATE UNIQUE INDEX IF NOT EXISTS idx_chat_messages_client_unique
      ON chat_messages(conversation_id, client_message_id)
      WHERE client_message_id IS NOT NULL`,
  ],
  [
    `CREATE INDEX IF NOT EXISTS idx_chat_messages_convo_created
      ON chat_messages(conversation_id, created_at)`,
  ],
  [
    `CREATE TABLE IF NOT EXISTS chat_outbox (
      id TEXT PRIMARY KEY NOT NULL,
      conversation_id TEXT NOT NULL,
      client_message_id TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      draft_json TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      last_error TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )`,
  ],
  [
    `CREATE INDEX IF NOT EXISTS idx_chat_outbox_created
      ON chat_outbox(created_at)`,
  ],
  [
    `CREATE TABLE IF NOT EXISTS chat_media_cache (
      attachment_id TEXT PRIMARY KEY NOT NULL,
      remote_url TEXT,
      local_uri TEXT,
      kind TEXT,
      updated_at TEXT NOT NULL
    )`,
  ],
];

export async function getChatDb(): Promise<DB> {
  if (db) return db;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    const opened = open({name: DB_NAME});
    await opened.executeBatch(SCHEMA_STATEMENTS);
    db = opened;
    return opened;
  })();

  try {
    return await initPromise;
  } catch (err) {
    initPromise = null;
    db = null;
    throw err;
  }
}

export async function closeChatDb(): Promise<void> {
  if (!db) return;
  const current = db;
  db = null;
  initPromise = null;
  current.close();
}

export function resetChatDbForTests() {
  db = null;
  initPromise = null;
}

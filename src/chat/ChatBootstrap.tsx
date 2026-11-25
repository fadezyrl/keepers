import {useEffect} from 'react';
import {getChatDb} from './chatDb';
import {drainChatOutbox, startChatOutboxWatcher, stopChatOutboxWatcher} from './chatOutbox';
import {connectChatSocket, setChatSocketHandlers} from './chatSocket';
import {useApp} from '../context/AppContext';

/**
 * Eager chat infra: open SQLite, keep a single socket, drain outbox on reconnect.
 */
export function ChatBootstrap() {
  const {authMode, user} = useApp();
  const ready = authMode === 'app' && Boolean(user.id);

  useEffect(() => {
    if (!ready) {
      stopChatOutboxWatcher();
      return;
    }

    let cancelled = false;
    (async () => {
      try {
        await getChatDb();
      } catch {
        // DB init failure is non-fatal for non-chat screens
      }
      if (cancelled) return;

      startChatOutboxWatcher();
      setChatSocketHandlers({
        onReconnect: () => {
          drainChatOutbox().catch(() => undefined);
        },
      });
      connectChatSocket().catch(() => undefined);
    })();

    return () => {
      cancelled = true;
      stopChatOutboxWatcher();
    };
  }, [ready]);

  return null;
}

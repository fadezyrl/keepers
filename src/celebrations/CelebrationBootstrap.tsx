import React, {useCallback, useEffect, useRef, useState} from 'react';
import {AppState, AppStateStatus} from 'react-native';
import {
  dismissCelebrationRequest,
  fetchPendingCelebrations,
  openCelebrationRequest,
} from '../api/keepersApi';
import {useApp} from '../context/AppContext';
import {CelebrationOverlay} from './CelebrationOverlay';
import type {PromotionCelebration} from './types';

let queuedCelebrationId: string | null = null;

export function queueCelebrationFromDeepLink(celebrationId: string | null | undefined) {
  if (celebrationId) queuedCelebrationId = String(celebrationId);
}

/**
 * Surfaces pending promotion rewards after login / app resume.
 * Never interrupts before auth; processes one celebration at a time.
 */
export function CelebrationBootstrap() {
  const {authMode, user} = useApp();
  const [queue, setQueue] = useState<PromotionCelebration[]>([]);
  const [active, setActive] = useState<PromotionCelebration | null>(null);
  const busyRef = useRef(false);
  const openedRef = useRef(false);
  const lastFetchRef = useRef(0);

  const loadPending = useCallback(
    async (force = false) => {
      if (authMode !== 'app' || !user.id || busyRef.current) return;
      // Avoid refetch churn while a reward is already on screen / queued.
      if (!force && (active || queue.length > 0)) return;
      const now = Date.now();
      if (!force && now - lastFetchRef.current < 4000) return;
      lastFetchRef.current = now;
      try {
        const data = await fetchPendingCelebrations();
        const items = (data.items || []) as PromotionCelebration[];
        setQueue(items);
        if (!active && items.length) {
          const preferred =
            (queuedCelebrationId &&
              items.find(i => i.id === queuedCelebrationId)) ||
            items[0];
          queuedCelebrationId = null;
          setActive(preferred);
          openedRef.current = false;
        }
      } catch {
        // Offline / transient — retry on next AppState active.
      }
    },
    [active, authMode, queue.length, user.id],
  );

  useEffect(() => {
    if (authMode !== 'app' || !user.id) {
      setQueue([]);
      setActive(null);
      return undefined;
    }
    void loadPending(true);
    const onChange = (state: AppStateStatus) => {
      if (state === 'active') void loadPending(false);
    };
    const sub = AppState.addEventListener('change', onChange);
    return () => sub.remove();
  }, [authMode, loadPending, user.id]);

  useEffect(() => {
    if (!active && queue.length) {
      setActive(queue[0]);
      openedRef.current = false;
    }
  }, [active, queue]);

  if (!active) return null;

  return (
    <CelebrationOverlay
      celebration={active}
      onOpened={() => {
        if (openedRef.current) return;
        openedRef.current = true;
        void openCelebrationRequest(active.id).catch(() => {
          openedRef.current = false;
        });
      }}
      onContinue={() => {
        busyRef.current = true;
        const currentId = active.id;
        void (async () => {
          try {
            if (!openedRef.current) {
              await openCelebrationRequest(currentId);
              openedRef.current = true;
            }
            await dismissCelebrationRequest(currentId);
          } catch {
            // Still advance local queue so the member is not stuck.
          } finally {
            setQueue(prev => prev.filter(item => item.id !== currentId));
            setActive(null);
            openedRef.current = false;
            busyRef.current = false;
          }
        })();
      }}
    />
  );
}

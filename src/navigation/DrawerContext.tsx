import React, {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from 'react';

type DrawerContextValue = {
  isDrawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;
  toggleDrawer: () => void;
  isCreateSheetOpen: boolean;
  openCreateSheet: () => void;
  closeCreateSheet: () => void;
};

const DrawerContext = createContext<DrawerContextValue | null>(null);

export function DrawerProvider({children}: {children: React.ReactNode}) {
  const [isDrawerOpen, setDrawerOpen] = useState(false);
  const [isCreateSheetOpen, setCreateSheetOpen] = useState(false);

  const openDrawer = useCallback(() => setDrawerOpen(true), []);
  const closeDrawer = useCallback(() => setDrawerOpen(false), []);
  const toggleDrawer = useCallback(() => setDrawerOpen(v => !v), []);
  const openCreateSheet = useCallback(() => setCreateSheetOpen(true), []);
  const closeCreateSheet = useCallback(() => setCreateSheetOpen(false), []);

  const value = useMemo(
    () => ({
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      isCreateSheetOpen,
      openCreateSheet,
      closeCreateSheet,
    }),
    [
      isDrawerOpen,
      openDrawer,
      closeDrawer,
      toggleDrawer,
      isCreateSheetOpen,
      openCreateSheet,
      closeCreateSheet,
    ],
  );

  return (
    <DrawerContext.Provider value={value}>{children}</DrawerContext.Provider>
  );
}

export function useAppDrawer(): DrawerContextValue {
  const ctx = useContext(DrawerContext);
  if (!ctx) {
    throw new Error('useAppDrawer must be used within DrawerProvider');
  }
  return ctx;
}

/** Safe for headers that may render outside the provider during splash. */
export function useAppDrawerOptional(): DrawerContextValue | null {
  return useContext(DrawerContext);
}

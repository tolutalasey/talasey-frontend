'use client';

import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';

export interface Picked {
  path: string;
  label: string;
}

interface Pick {
  picked: Picked | null;
  missed: boolean;
  // A link clicked on the page preview that isn't written in this form, like /pergolas/.
  followed: string | null;
  showAll: boolean;
  // Typing straight into the page, with the panel put away.
  onPage: boolean;
  // The section of the form open in the panel, by its number; null shows the list of sections.
  openSection: number | null;
  pick: (picked: Picked | null) => void;
  miss: () => void;
  follow: (path: string) => void;
  setShowAll: (showAll: boolean) => void;
  setOnPage: (onPage: boolean) => void;
  setOpenSection: (section: number | null) => void;
}

const PickContext = createContext<Pick | null>(null);

// What was clicked on the page preview, shared by the preview and the form beside it.
export function PickProvider({ children }: { children: ReactNode }) {
  const [picked, setPicked] = useState<Picked | null>(null);
  const [missed, setMissed] = useState(false);
  const [followed, setFollowed] = useState<string | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [onPage, setOnPage] = useState(false);
  const [openSection, setOpenSection] = useState<number | null>(null);

  const value = useMemo<Pick>(
    () => ({
      picked,
      missed,
      followed,
      showAll,
      onPage,
      openSection,
      pick: (next) => {
        setPicked(next);
        setMissed(false);
        setFollowed(null);
      },
      miss: () => {
        setPicked(null);
        setMissed(true);
        setFollowed(null);
      },
      follow: (path) => {
        setPicked(null);
        setMissed(false);
        setFollowed(path);
      },
      setShowAll,
      setOnPage,
      setOpenSection,
    }),
    [picked, missed, followed, showAll, onPage, openSection],
  );

  return <PickContext.Provider value={value}>{children}</PickContext.Provider>;
}

export function usePick(): Pick | null {
  return useContext(PickContext);
}

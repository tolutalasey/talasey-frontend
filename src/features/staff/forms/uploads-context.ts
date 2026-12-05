'use client';

import { createContext, useContext } from 'react';

// Sends a field's chosen file before the form saves. What comes back replaces the file in what
// is saved, or is a problem to show on that field.
export type BeforeSave = () => Promise<
  { field: string; value: string } | { field: string; problem: string } | null
>;

export const BeforeSaveContext = createContext<((step: BeforeSave) => () => void) | null>(null);

export const useBeforeSave = () => useContext(BeforeSaveContext);

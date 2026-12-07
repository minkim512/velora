import React, { createContext, useContext, useState } from 'react';
import { Pro, Service, Slot, VenueSummary } from './api';

/** In-progress booking carried across the venue → pro → time → review steps. */
export type Draft = { venue?: VenueSummary; service?: Service; pro?: Pro | null; slot?: Slot; note?: string };

const DraftCtx = createContext<{ draft: Draft; set: (d: Partial<Draft>) => void; reset: () => void }>(null as never);

export function DraftProvider({ children }: { children: React.ReactNode }) {
  const [draft, setDraft] = useState<Draft>({});
  return (
    <DraftCtx.Provider value={{ draft, set: (d) => setDraft((x) => ({ ...x, ...d })), reset: () => setDraft({}) }}>
      {children}
    </DraftCtx.Provider>
  );
}

export const useDraft = () => useContext(DraftCtx);

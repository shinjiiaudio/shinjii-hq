import { createContext, useContext, useState, type ReactNode } from 'react';
import type { Tree } from '../lib/skills';
import type { SplitCode } from '../lib/training';

export type SheetState =
  | { kind: 'settings' }
  | { kind: 'fuelGoal' }
  | { kind: 'session'; split: SplitCode }
  | { kind: 'levelUp'; tree: Tree }
  | null;

const Ctx = createContext<{ sheet: SheetState; open: (s: SheetState) => void; close: () => void } | null>(null);

export function UiProvider({ children }: { children: ReactNode }) {
  const [sheet, setSheet] = useState<SheetState>(null);
  return <Ctx.Provider value={{ sheet, open: setSheet, close: () => setSheet(null) }}>{children}</Ctx.Provider>;
}

export function useUi() {
  const v = useContext(Ctx);
  if (!v) throw new Error('useUi outside UiProvider');
  return v;
}

/*
 * PURPOSE:
 * Header contextual state provider for public area identity attribution.
 *
 * FLOW:
 * Application Root -> HeaderProvider -> HeaderContext.
 *
 * RESPONSIBILITY:
 * Provides contextual areaName state allowing AreaPage and ProjectPage to dynamically
 * communicate area identity in the shared GlobalHeader without header duplication or extra API calls.
 */

import { createContext, useContext, useState } from "react";
import type { ReactNode } from "react";

type HeaderContextType = {
  areaName: string | null;
  setAreaName: (name: string | null) => void;
};

const HeaderContext = createContext<HeaderContextType | undefined>(undefined);

export function HeaderProvider({ children }: { children: ReactNode }) {
  const [areaName, setAreaName] = useState<string | null>(null);

  return (
    <HeaderContext.Provider value={{ areaName, setAreaName }}>
      {children}
    </HeaderContext.Provider>
  );
}

export function useHeader() {
  const context = useContext(HeaderContext);
  if (!context) {
    throw new Error("useHeader must be used within a HeaderProvider");
  }
  return context;
}

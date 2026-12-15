"use client";

import { createContext, useContext, type ReactNode } from "react";

/** Valores de configuración que necesita la interfaz. Nunca incluye secretos. */
export type UiConfig = {
  locale: string;
  timeZone: string;
  bugType: string;
  planningState: string;
  deliveredState: string;
  selectableStates: string[];
  devTags: string[];
  qaTag: string;
  qaStage: string;
  defaultTaskTitle: string;
  notifyActions: string[];
  report: {
    taskName: string;
    minHours: number;
    minDescriptionLength: number;
    defaultTransport: string;
    favoriteTransports: string[];
  };
  documents: { id: string; label: string }[];
};

const ConfigContext = createContext<UiConfig | null>(null);

export const ConfigProvider = ({ value, children }: { value: UiConfig; children: ReactNode }) => (
  <ConfigContext.Provider value={value}>{children}</ConfigContext.Provider>
);

export function useConfig(): UiConfig {
  const config = useContext(ConfigContext);
  if (!config) throw new Error("useConfig se usó fuera de ConfigProvider");
  return config;
}

"use client";

import { createContext, type ReactNode, useContext, useEffect, useState } from "react";

import { type AppLocale, routing } from "@/i18n/routing";

type LocaleAvailabilityContextValue = {
  availableLocales: readonly AppLocale[];
  setAvailableLocales: (locales: readonly AppLocale[]) => void;
};

const LocaleAvailabilityContext = createContext<LocaleAvailabilityContextValue | null>(null);

export function LocaleAvailabilityProvider({ children }: { children: ReactNode }) {
  const [availableLocales, setAvailableLocales] = useState<readonly AppLocale[]>(routing.locales);

  return (
    <LocaleAvailabilityContext.Provider value={{ availableLocales, setAvailableLocales }}>
      {children}
    </LocaleAvailabilityContext.Provider>
  );
}

export function useAvailableLocales(): readonly AppLocale[] {
  const context = useContext(LocaleAvailabilityContext);
  return context ? context.availableLocales : routing.locales;
}

export function LocaleAvailability({ locales }: { locales: readonly AppLocale[] }) {
  const context = useContext(LocaleAvailabilityContext);

  useEffect(() => {
    if (!context) return;
    context.setAvailableLocales(locales);
    return () => {
      context.setAvailableLocales(routing.locales);
    };
  }, [context, locales]);

  return null;
}

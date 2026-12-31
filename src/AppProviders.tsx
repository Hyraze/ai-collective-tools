import type { ReactNode } from 'react';
import { LocaleProvider, type LocaleCode } from './lib/i18n';
import { AuthProvider } from './context/AuthContext';
import { FavoritesProvider } from './context/FavoritesContext';
import {
  PublicDataContext,
  type PublicData,
} from './context/PublicDataContext';

export function AppProviders({
  children,
  snapshot,
  locale = 'en',
}: {
  children: ReactNode;
  snapshot: { path: string; data: PublicData } | null;
  locale?: LocaleCode;
}) {
  return (
    <LocaleProvider locale={locale}>
    <PublicDataContext.Provider value={snapshot}>
      <AuthProvider>
        <FavoritesProvider>{children}</FavoritesProvider>
      </AuthProvider>
    </PublicDataContext.Provider>
    </LocaleProvider>
  );
}

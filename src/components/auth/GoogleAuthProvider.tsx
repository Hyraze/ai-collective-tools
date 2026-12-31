import type { ReactNode } from 'react';
import { GoogleOAuthProvider } from '@react-oauth/google';

/**
 * Google sign-in loads the gsi script, so the provider lives inside the
 * lazy Login/Register chunks instead of AppProviders — every other page
 * (homepage included) ships zero Google JS.
 */
export function GoogleAuthProvider({ children }: { children: ReactNode }) {
  return (
    <GoogleOAuthProvider clientId={import.meta.env.VITE_GOOGLE_CLIENT_ID || 'your-google-client-id'}>
      {children}
    </GoogleOAuthProvider>
  );
}

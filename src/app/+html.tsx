import { ScrollViewStyleReset } from 'expo-router/html';
import type { ReactNode } from 'react';

/**
 * Web-only HTML document shell (Expo Router convention: +html.tsx).
 * Sets the browser tab title for the web export / future Vercel deploy.
 * This file is ignored on iOS/Android.
 */
export default function Root({ children }: { children: ReactNode }) {
  return (
    <html lang="id">
      <head>
        <meta charSet="utf-8" />
        <meta httpEquiv="X-UA-Compatible" content="IE=edge" />
        <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no" />
        <title>JoBento — Catatan Makan &amp; Nutrisi</title>
        <meta
          name="description"
          content="Catat makanan per bulan dengan makro dan mikronutrien."
        />
        <ScrollViewStyleReset />
      </head>
      <body style={{ backgroundColor: '#F4F4F6' }}>{children}</body>
    </html>
  );
}

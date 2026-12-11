import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import ServiceWorkerRegister from '@/components/service-worker-register';
import { getPublicSiteUrl } from '@/lib/site-url.js';

const publicSiteUrl = getPublicSiteUrl();

export const viewport: Viewport = {
  themeColor: '#18372f',
};

export const metadata: Metadata = {
  metadataBase: publicSiteUrl ? new URL(publicSiteUrl) : undefined,
  title: 'Maharaj Ji Ram Jyoti | A Digital Seva for Shri Ram',
  description: 'A peaceful, non-commercial digital seva inspired by Neem Karoli Baba Maharaj Ji. Remember Shri Ram, one naam at a time.',
  applicationName: 'Maharaj Ji Ram Jyoti',
  keywords: ['Neem Karoli Baba', 'Maharaj Ji', 'Shri Ram', 'Ram Naam Jaap', 'Digital Seva', 'Hanuman Ji'],
  manifest: '/manifest.webmanifest',
  icons: {
    icon: [
      { url: '/favicon.png', sizes: '64x64', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: '/favicon.png',
  },
  appleWebApp: { capable: true, title: 'Ram Jyoti', statusBarStyle: 'default' },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
  openGraph: { title: 'Maharaj Ji Ram Jyoti', description: 'A peaceful digital seva for Shri Ram Naam Jaap.', type: 'website', siteName: 'Maharaj Ji Ram Jyoti', locale: 'hi_IN' },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <html lang="hi"><body>{children}<ServiceWorkerRegister /></body></html>;
}

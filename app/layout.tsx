import type { Metadata, Viewport } from 'next';
import type { ReactNode } from 'react';
import './globals.css';
import ServiceWorkerRegister from '@/components/service-worker-register';
import { resolveConfiguredSiteUrl } from '@/lib/site-url.js';
import { buildWebSiteJsonLd, isPreviewDeployment, serializeJsonLd } from '@/lib/seo.js';

const previewDeployment = isPreviewDeployment();
const publicSiteUrl = previewDeployment ? null : resolveConfiguredSiteUrl();
const websiteJsonLd = serializeJsonLd(buildWebSiteJsonLd(publicSiteUrl));

export const viewport: Viewport = {
  themeColor: '#18372f',
};

export const metadata: Metadata = {
  metadataBase: publicSiteUrl ? new URL(publicSiteUrl) : undefined,
  title: 'Maharaj Ji Ram Jyoti | Dedicated to Neem Karoli Baba Maharaj Ji',
  description: 'एक विश्व, एक संकल्प, एक नाम — श्री राम। Dedicated to Neem Karoli Baba Maharaj Ji — an independent Global Ram Naam Sankalp and digital seva in Hindi, English & Gujarati (રામ નામ સ્મરણ).',
  applicationName: 'Maharaj Ji Ram Jyoti',
  keywords: [
    'Neem Karoli Baba',
    'Maharaj Ji',
    'Maharaj Ji Ram Jyoti',
    'Shri Ram',
    'Ram Naam Jaap',
    'Global Ram Naam Sankalp',
    'Digital Seva',
    'Hanuman Ji',
    'नीम करोली बाबा',
    'राम नाम जाप',
    'महाराज जी राम ज्योति',
    'નીમ કરોલી બાબા',
    'રામ નામ જાપ',
  ],
  manifest: '/manifest.webmanifest',
  ...(publicSiteUrl ? { alternates: { canonical: '/' } } : {}),
  icons: {
    icon: [
      { url: '/favicon.png', sizes: '64x64', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    ],
    apple: [{ url: '/apple-icon.png', sizes: '180x180', type: 'image/png' }],
    shortcut: '/favicon.png',
  },
  appleWebApp: { capable: true, title: 'Ram Jyoti', statusBarStyle: 'default' },
  robots: previewDeployment
    ? { index: false, follow: false, nocache: true }
    : { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1, 'max-video-preview': -1 } },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    alternateLocale: ['hi_IN', 'gu_IN'],
    siteName: 'Maharaj Ji Ram Jyoti',
    title: 'Maharaj Ji Ram Jyoti | Digital Ram Naam Jaap',
    description: 'Experience Shri Ram Naam Jaap with a Digital Rudraksha Mala and Digital Jyoti.',
    ...(publicSiteUrl ? { url: publicSiteUrl } : {}),
    ...(publicSiteUrl
      ? {
          images: [
            {
              url: `${publicSiteUrl}/images/maharaj-ji-ram-jyoti-og.jpg`,
              width: 1200,
              height: 630,
              alt: 'Maharaj Ji Ram Jyoti — Digital Ram Naam Jaap, Rudraksha Mala, and Digital Jyoti',
            },
          ],
        }
      : {}),
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Maharaj Ji Ram Jyoti | Digital Ram Naam Jaap',
    description: 'Experience Shri Ram Naam Jaap with a Digital Rudraksha Mala and Digital Jyoti.',
    ...(publicSiteUrl ? { images: [`${publicSiteUrl}/images/maharaj-ji-ram-jyoti-og.jpg`] } : {}),
  },
};

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="hi">
      <body>
        <script type="application/ld+json">{websiteJsonLd}</script>
        {children}
        <ServiceWorkerRegister />
      </body>
    </html>
  );
}

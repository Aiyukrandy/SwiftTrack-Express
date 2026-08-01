import './globals.css';
import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import { ThemeProvider } from '@/components/providers/theme-provider';
import { AuthProvider } from '@/components/providers/auth-provider';
import { Toaster } from '@/components/ui/sonner';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL('https://swifttrack.express'),
  title: {
    default: 'SwiftTrack Express — Global Shipment & Package Tracking',
    template: '%s | SwiftTrack Express',
  },
  description:
    'Track your shipments in real time with SwiftTrack Express. Air, road, sea, and express freight logistics trusted by businesses worldwide.',
  keywords: [
    'shipment tracking',
    'package tracking',
    'logistics',
    'freight forwarding',
    'express shipping',
    'international shipping',
    'SwiftTrack Express',
  ],
  authors: [{ name: 'SwiftTrack Express' }],
  creator: 'SwiftTrack Express',
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: 'https://swifttrack.express',
    siteName: 'SwiftTrack Express',
    title: 'SwiftTrack Express — Global Shipment & Package Tracking',
    description:
      'Track your shipments in real time with SwiftTrack Express. Air, road, sea, and express freight logistics trusted by businesses worldwide.',
    images: [
      {
        url: 'https://images.pexels.com/photos/4456574/pexels-photo-4456574.jpeg?auto=compress&cs=tinysrgb&w=1200&h=630&fit=crop',
        width: 1200,
        height: 630,
        alt: 'SwiftTrack Express logistics operations',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SwiftTrack Express — Global Shipment & Package Tracking',
    description:
      'Track your shipments in real time with SwiftTrack Express. Air, road, sea, and express freight logistics trusted by businesses worldwide.',
    images: [
      'https://images.pexels.com/photos/4456574/pexels-photo-4456574.jpeg?auto=compress&cs=tinysrgb&w=1200&h=630&fit=crop',
    ],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
    },
  },
  alternates: {
    canonical: 'https://swifttrack.express',
  },
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#0B63CE' },
    { media: '(prefers-color-scheme: dark)', color: '#081C3A' },
  ],
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${inter.variable} font-sans antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="light"
          enableSystem
          disableTransitionOnChange
        >
          <AuthProvider>
            {children}
            <Toaster richColors position="top-right" />
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

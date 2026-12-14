import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';

const inter = localFont({
  src: [
    {
      path: '../../public/fonts/InterVariable.woff2',
      weight: '100 900',
      style: 'normal',
    },
    {
      path: '../../public/fonts/InterVariable-Italic.woff2',
      weight: '100 900',
      style: 'italic',
    },
  ],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Piko — Tap. Menu. Pay.',
    template: '%s · Piko',
  },
  description:
    'A sleek NFC + QR table tag connected to a fast, customizable restaurant page—giving guests instant access to the menu, Wi-Fi, and payment details with zero paper clutter and zero app downloads.',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Piko',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#ffffff',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="antialiased selection:bg-rose-600/15 selection:text-rose-700">
        {children}
      </body>
    </html>
  );
}

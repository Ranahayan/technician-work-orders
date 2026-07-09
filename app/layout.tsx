import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Mono, IBM_Plex_Sans, Space_Grotesk } from 'next/font/google';
import Link from 'next/link';

import './globals.css';
import { BrandMark } from '@/components/brand-mark';
import { buttonVariants } from '@/components/ui/button';
import { ToastProvider } from '@/components/ui/toast';
import { t } from '@/lib/i18n';

const display = Space_Grotesk({ subsets: ['latin'], weight: ['500', '600', '700'], variable: '--font-space-grotesk' });
const sans = IBM_Plex_Sans({ subsets: ['latin'], weight: ['400', '500', '600'], variable: '--font-plex-sans' });
const mono = IBM_Plex_Mono({ subsets: ['latin'], weight: ['400', '500'], variable: '--font-plex-mono' });

export const metadata: Metadata = {
  title: { default: 'Work Orders', template: '%s · Work Orders' },
  description: 'Create, track, and manage technician work orders.',
};

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#f4f6f8' },
    { media: '(prefers-color-scheme: dark)', color: '#0f1113' },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable} ${mono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-field font-sans text-ink">
        <ToastProvider>
          <a
            href="#main-content"
            className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:border focus:border-line focus:bg-panel focus:px-3 focus:py-2 focus:text-sm focus:font-medium"
          >
            {t('a11y.skipToContent')}
          </a>
          <header className="sticky top-0 z-20 border-b border-line bg-panel/80 backdrop-blur">
            <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-4">
              <Link href="/" className="flex items-center gap-2 rounded-md" aria-label={t('app.name')}>
                <BrandMark className="h-5 w-5" />
                <span className="font-display text-base font-bold uppercase tracking-tight">
                  Work<span className="text-blueprint">Orders</span>
                </span>
              </Link>
              <Link href="/work-orders/new" className={buttonVariants({ variant: 'primary', size: 'sm' })}>
                <PlusIcon />
                {t('action.new')}
              </Link>
            </div>
          </header>

          <main id="main-content" tabIndex={-1} className="flex-1">
            <div className="mx-auto w-full max-w-5xl px-4 py-8 sm:py-10">{children}</div>
          </main>

          <footer className="border-t border-line">
            <div className="mx-auto max-w-5xl px-4 py-5 text-xs text-steel">{t('app.footer')}</div>
          </footer>
        </ToastProvider>
      </body>
    </html>
  );
}

function PlusIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
      <path d="M8 3.5v9M3.5 8h9" />
    </svg>
  );
}

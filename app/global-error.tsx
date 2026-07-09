'use client';

// Last-resort boundary for errors thrown by the root layout itself, which
// `app/error.tsx` cannot catch. It replaces the whole document, so it renders
// its own <html>/<body> and uses inline styles (the app's CSS/layout may be
// exactly what failed). The in-app error.tsx handles the common case.
export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          fontFamily: 'system-ui, sans-serif',
          background: '#0f1113',
          color: '#e7eaee',
        }}
      >
        <main style={{ textAlign: 'center', padding: '2rem', maxWidth: '28rem' }}>
          <h1 style={{ fontSize: '1.25rem', fontWeight: 600, margin: '0 0 0.5rem' }}>Something went wrong</h1>
          <p style={{ fontSize: '0.875rem', color: '#9aa4ae', margin: '0 0 1.5rem' }}>
            An unexpected error occurred. Please try again.
          </p>
          <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center' }}>
            <button
              type="button"
              onClick={reset}
              style={{
                cursor: 'pointer',
                borderRadius: '0.375rem',
                border: 'none',
                padding: '0.5rem 1rem',
                fontSize: '0.875rem',
                fontWeight: 500,
                background: '#e7eaee',
                color: '#0f1113',
              }}
            >
              Try again
            </button>
            {/* Intentional full-page reload (not next/link): after a root-level
                crash a soft navigation can't reliably recover the app. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              style={{
                borderRadius: '0.375rem',
                border: '1px solid #3a4048',
                padding: '0.5rem 1rem',
                fontSize: '0.875rem',
                fontWeight: 500,
                color: '#e7eaee',
                textDecoration: 'none',
              }}
            >
              Back to work orders
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}

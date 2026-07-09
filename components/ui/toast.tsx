'use client';

import { type ReactNode, createContext, useCallback, useContext, useRef, useState } from 'react';

import { cn } from '@/lib/cn';

type ToastVariant = 'success' | 'error';
type ToastItem = { id: number; message: string; variant: ToastVariant };
type ToastFn = (message: string, variant?: ToastVariant) => void;

const ToastContext = createContext<ToastFn | null>(null);

/** Show a transient toast. No-ops safely if used outside a ToastProvider. */
export function useToast(): ToastFn {
  return useContext(ToastContext) ?? (() => {});
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(0);

  const toast = useCallback<ToastFn>((message, variant = 'success') => {
    const id = (nextId.current += 1);
    setToasts((prev) => [...prev, { id, message, variant }]);
    setTimeout(() => setToasts((prev) => prev.filter((item) => item.id !== id)), 4000);
  }, []);

  return (
    <ToastContext.Provider value={toast}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4" aria-live="polite">
        {toasts.map((item) => (
          <div
            key={item.id}
            role={item.variant === 'error' ? 'alert' : 'status'}
            className={cn(
              'pointer-events-auto flex max-w-sm items-center gap-2 rounded-md border bg-panel px-3 py-2 text-sm shadow-lg',
              item.variant === 'error' ? 'border-danger/40 text-danger' : 'border-line-strong text-ink',
            )}
          >
            <span aria-hidden className={item.variant === 'error' ? 'text-danger' : 'text-[color:var(--status-done-dot)]'}>
              {item.variant === 'error' ? '⚠' : '✓'}
            </span>
            {item.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

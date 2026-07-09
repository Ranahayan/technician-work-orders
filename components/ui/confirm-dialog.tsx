'use client';

import { type ReactNode, useEffect, useRef } from 'react';

import { Button } from '@/components/ui/button';
import { t } from '@/lib/i18n';

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  pending?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

/**
 * Accessible confirmation dialog built on the native <dialog> element, which
 * gives us the focus trap, Escape-to-close, backdrop, and focus restoration for
 * free. The first focusable control is Cancel (safe default on Enter).
 */
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  cancelLabel,
  destructive = false,
  pending = false,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    else if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      aria-labelledby="confirm-dialog-title"
      className="m-auto max-w-sm rounded-lg border border-line bg-panel p-0 text-ink backdrop:bg-black/40 backdrop:backdrop-blur-sm"
      onCancel={(event) => {
        event.preventDefault();
        if (!pending) onCancel();
      }}
      onClick={(event) => {
        if (event.target === ref.current && !pending) onCancel();
      }}
    >
      <div className="space-y-4 p-5">
        <div className="space-y-1">
          <h2 id="confirm-dialog-title" className="font-display text-base font-semibold">
            {title}
          </h2>
          {description ? <p className="text-sm text-steel">{description}</p> : null}
        </div>
        <div className="flex justify-end gap-3">
          <Button variant="secondary" size="sm" onClick={onCancel} disabled={pending}>
            {cancelLabel ?? t('action.cancel')}
          </Button>
          <Button variant={destructive ? 'danger' : 'primary'} size="sm" onClick={onConfirm} disabled={pending}>
            {confirmLabel ?? t('action.confirm')}
          </Button>
        </div>
      </div>
    </dialog>
  );
}

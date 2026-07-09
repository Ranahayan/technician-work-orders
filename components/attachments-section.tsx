'use client';

import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast } from '@/components/ui/toast';
import { ATTACHMENT_ACCEPT } from '@/lib/attachment-limits';
import { formatFileSize } from '@/lib/format';
import { t } from '@/lib/i18n';
import type { Attachment } from '@/lib/types';

export function AttachmentsSection({
  orderId,
  attachments,
  readOnly = false,
}: {
  orderId: string;
  attachments: Attachment[];
  /** Detail/view uses this: list + download only, no add/remove controls. */
  readOnly?: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [toRemove, setToRemove] = useState<Attachment | null>(null);

  async function upload(files: FileList | null) {
    if (!files || files.length === 0) return;
    setPending(true);
    const body = new FormData();
    for (const file of Array.from(files)) body.append('file', file);
    try {
      const response = await fetch(`/api/work-orders/${orderId}/attachments`, { method: 'POST', body });
      if (response.ok) {
        toast(t('attachments.added'), 'success');
        router.refresh();
      } else {
        const data = (await response.json().catch(() => ({}))) as { error?: string };
        toast(data.error ?? t('form.error.generic'), 'error');
      }
    } catch {
      toast(t('form.error.generic'), 'error');
    } finally {
      if (inputRef.current) inputRef.current.value = '';
      setPending(false);
    }
  }

  async function confirmRemove() {
    const attachment = toRemove;
    if (!attachment) return;
    setPending(true);
    try {
      await fetch(`/api/work-orders/${orderId}/attachments/${attachment.id}`, { method: 'DELETE' });
      toast(t('attachments.removed'), 'success');
      router.refresh();
    } catch {
      toast(t('form.error.generic'), 'error');
    } finally {
      setPending(false);
      setToRemove(null);
    }
  }

  return (
    <section className="space-y-3">
      <h2 className="text-xs font-semibold uppercase tracking-widest text-steel">{t('attachments.heading')}</h2>

      {attachments.length > 0 ? (
        <ul className="grid gap-2 sm:grid-cols-2">
          {attachments.map((attachment) => {
            const url = `/api/work-orders/${orderId}/attachments/${attachment.id}`;
            const isImage = attachment.contentType.startsWith('image/');
            return (
              <li key={attachment.id} className="flex items-center gap-3 rounded-md border border-line bg-panel-2 p-2">
                {isImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={url}
                    alt={attachment.filename}
                    width={44}
                    height={44}
                    loading="lazy"
                    decoding="async"
                    className="h-11 w-11 shrink-0 rounded object-cover"
                  />
                ) : (
                  <span aria-hidden className="flex h-11 w-11 shrink-0 items-center justify-center rounded bg-field text-steel">
                    <FileIcon />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <a
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    translate="no"
                    className="block truncate text-sm font-medium hover:text-blueprint"
                  >
                    {attachment.filename}
                  </a>
                  <span className="text-xs text-steel">{formatFileSize(attachment.size)}</span>
                </div>
                {readOnly ? null : (
                  <button
                    type="button"
                    onClick={() => setToRemove(attachment)}
                    disabled={pending}
                    aria-label={t('attachments.remove', { name: attachment.filename })}
                    className="shrink-0 rounded p-1 text-steel hover:bg-field hover:text-danger disabled:opacity-50"
                  >
                    <CloseIcon />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-steel">{t('attachments.empty')}</p>
      )}

      {readOnly ? null : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={inputRef}
              type="file"
              multiple
              accept={ATTACHMENT_ACCEPT}
              onChange={(event) => upload(event.target.files)}
              className="hidden"
              tabIndex={-1}
              aria-hidden
            />
            <Button type="button" variant="secondary" size="sm" onClick={() => inputRef.current?.click()} disabled={pending}>
              {pending ? t('attachments.uploading') : t('attachments.add')}
            </Button>
            <span className="text-xs text-steel">{t('attachments.hint')}</span>
          </div>

          <ConfirmDialog
            open={toRemove !== null}
            title={t('attachments.remove.title')}
            description={t('attachments.deleteConfirm')}
            confirmLabel={t('action.delete')}
            destructive
            pending={pending}
            onConfirm={confirmRemove}
            onCancel={() => setToRemove(null)}
          />
        </>
      )}
    </section>
  );
}

function FileIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
      <path d="M9 1.75H4.5A1.5 1.5 0 0 0 3 3.25v9.5a1.5 1.5 0 0 0 1.5 1.5h7a1.5 1.5 0 0 0 1.5-1.5V5.75L9 1.75Z" />
      <path d="M9 1.75v4h4" />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden>
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}

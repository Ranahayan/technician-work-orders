'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { type FormEvent, type ReactNode, useRef, useState } from 'react';

import { AttachmentsSection } from '@/components/attachments-section';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input, Select, Textarea } from '@/components/ui/form-controls';
import { useToast } from '@/components/ui/toast';
import {
  ATTACHMENT_ACCEPT,
  ATTACHMENT_MAX_COUNT,
  ATTACHMENT_MAX_FILE_SIZE,
  isAllowedAttachmentType,
} from '@/lib/attachment-limits';
import {
  DEFAULT_PRIORITY,
  DEFAULT_STATUS,
  DESCRIPTION_MAX_LENGTH,
  PRIORITIES,
  type Priority,
  STATUSES,
  type Status,
  TITLE_MAX_LENGTH,
} from '@/lib/constants';
import { formatFileSize } from '@/lib/format';
import { priorityLabel, statusLabel, t } from '@/lib/i18n';
import { type FieldErrors, parseCreateWorkOrder, parseUpdateWorkOrder } from '@/lib/schema';
import type { WorkOrder } from '@/lib/types';

type WorkOrderFormProps = {
  mode: 'create' | 'edit';
  /** Required in edit mode; ignored in create mode. */
  workOrder?: WorkOrder;
};

// Order used to move focus to the first field with an error on submit.
const FIELD_ORDER = ['title', 'description', 'priority', 'status'] as const;

/**
 * Reusable create/edit form. Validates client-side with the same Zod schema as
 * the server (instant feedback), submits to the Route Handlers, and surfaces
 * server-side field errors too. In create mode it can also attach files: the
 * order is created first, then the selected files are uploaded to it. On success
 * it navigates to the detail page (force-dynamic pages refetch fresh data).
 */
export function WorkOrderForm({ mode, workOrder }: WorkOrderFormProps) {
  const router = useRouter();
  const toast = useToast();
  const isEdit = mode === 'edit';

  const [title, setTitle] = useState(workOrder?.title ?? '');
  const [description, setDescription] = useState(workOrder?.description ?? '');
  const [priority, setPriority] = useState<Priority>(workOrder?.priority ?? DEFAULT_PRIORITY);
  const [status, setStatus] = useState<Status>(workOrder?.status ?? DEFAULT_STATUS);
  const [files, setFiles] = useState<File[]>([]);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const attachInputRef = useRef<HTMLInputElement>(null);

  function showErrors(next: FieldErrors) {
    setErrors(next);
    const first = FIELD_ORDER.find((field) => next[field]);
    if (first) document.getElementById(first)?.focus();
  }

  function addFiles(list: FileList | null) {
    if (!list) return;
    const picked = Array.from(list);
    const valid = picked.filter((file) => isAllowedAttachmentType(file.type) && file.size <= ATTACHMENT_MAX_FILE_SIZE);
    setFiles((prev) => {
      const seen = new Set(prev.map((file) => `${file.name}:${file.size}`));
      const additions = valid.filter((file) => !seen.has(`${file.name}:${file.size}`));
      return [...prev, ...additions].slice(0, ATTACHMENT_MAX_COUNT);
    });
    if (valid.length < picked.length) toast(t('attachments.rejected'), 'error');
    if (attachInputRef.current) attachInputRef.current.value = '';
  }

  function removeFile(index: number) {
    setFiles((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = isEdit
      ? parseUpdateWorkOrder({ title, description, priority, status })
      : parseCreateWorkOrder({ title, description, priority });
    if (!parsed.success) {
      showErrors(parsed.errors);
      return;
    }

    setErrors({});
    setPending(true);
    try {
      const response = await fetch(isEdit ? `/api/work-orders/${workOrder?.id}` : '/api/work-orders', {
        method: isEdit ? 'PUT' : 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });

      if (response.status === 400) {
        const body = (await response.json()) as { errors?: FieldErrors };
        showErrors(body.errors ?? {});
        setPending(false);
        return;
      }
      if (!response.ok) {
        setFormError(t('form.error.generic'));
        setPending(false);
        return;
      }

      const saved = (await response.json()) as WorkOrder;

      // Second phase: upload any selected files to the new order.
      let uploadFailed = false;
      if (!isEdit && files.length > 0) {
        const body = new FormData();
        for (const file of files) body.append('file', file);
        try {
          const uploadResponse = await fetch(`/api/work-orders/${saved.id}/attachments`, { method: 'POST', body });
          uploadFailed = !uploadResponse.ok;
        } catch {
          uploadFailed = true;
        }
      }

      toast(
        uploadFailed ? t('attachments.uploadFailed') : isEdit ? t('form.success.updated') : t('form.success.created'),
        uploadFailed ? 'error' : 'success',
      );
      // All data pages are force-dynamic, so navigating refetches fresh data.
      router.push(`/work-orders/${saved.id}`);
    } catch {
      setFormError(t('form.error.generic'));
      setPending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      {formError ? (
        <p role="alert" className="rounded-md border border-danger/30 bg-danger/10 px-3 py-2 text-sm text-danger">
          {formError}
        </p>
      ) : null}

      <Field id="title" label={t('field.title')} error={errors.title}>
        <Input
          id="title"
          name="title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          maxLength={TITLE_MAX_LENGTH}
          placeholder={t('form.title.placeholder')}
          autoComplete="off"
          aria-invalid={Boolean(errors.title)}
          aria-describedby={errors.title ? 'title-error' : undefined}
        />
      </Field>

      <Field id="description" label={t('field.description')} hint={t('form.hint.optional')} error={errors.description}>
        <Textarea
          id="description"
          name="description"
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={DESCRIPTION_MAX_LENGTH}
          placeholder={t('form.description.placeholder')}
          autoComplete="off"
          aria-invalid={Boolean(errors.description)}
          aria-describedby={errors.description ? 'description-error' : undefined}
        />
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="priority" label={t('field.priority')} error={errors.priority}>
          <Select
            id="priority"
            name="priority"
            value={priority}
            onChange={(event) => setPriority(event.target.value as Priority)}
            aria-invalid={Boolean(errors.priority)}
            aria-describedby={errors.priority ? 'priority-error' : undefined}
          >
            {PRIORITIES.map((value) => (
              <option key={value} value={value}>
                {priorityLabel(value)}
              </option>
            ))}
          </Select>
        </Field>

        {isEdit ? (
          <Field id="status" label={t('field.status')} error={errors.status}>
            <Select
              id="status"
              name="status"
              value={status}
              onChange={(event) => setStatus(event.target.value as Status)}
              aria-invalid={Boolean(errors.status)}
              aria-describedby={errors.status ? 'status-error' : undefined}
            >
              {STATUSES.map((value) => (
                <option key={value} value={value}>
                  {statusLabel(value)}
                </option>
              ))}
            </Select>
          </Field>
        ) : null}
      </div>

      {!isEdit ? (
        <div className="grid gap-1.5">
          <span className="text-sm font-medium">
            {t('field.attachments')}
            <span className="ml-1.5 font-normal text-steel">{t('form.hint.optional')}</span>
          </span>
          {files.length > 0 ? (
            <ul className="grid gap-1.5">
              {files.map((file, index) => (
                <li
                  key={`${file.name}:${file.size}:${index}`}
                  className="flex items-center gap-2 rounded-md border border-line bg-panel-2 px-2 py-1.5 text-sm"
                >
                  <span className="min-w-0 flex-1 truncate" translate="no">
                    {file.name}
                  </span>
                  <span className="shrink-0 text-xs text-steel">{formatFileSize(file.size)}</span>
                  <button
                    type="button"
                    onClick={() => removeFile(index)}
                    aria-label={t('attachments.remove', { name: file.name })}
                    className="shrink-0 rounded p-1 text-steel hover:bg-field hover:text-danger"
                  >
                    <svg viewBox="0 0 16 16" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden>
                      <path d="M4 4l8 8M12 4l-8 8" />
                    </svg>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={attachInputRef}
              type="file"
              multiple
              accept={ATTACHMENT_ACCEPT}
              onChange={(event) => addFiles(event.target.files)}
              className="hidden"
              tabIndex={-1}
              aria-hidden
            />
            <Button type="button" variant="secondary" size="sm" onClick={() => attachInputRef.current?.click()}>
              {t('attachments.add')}
            </Button>
            <span className="text-xs text-steel">{t('attachments.hint')}</span>
          </div>
        </div>
      ) : workOrder ? (
        // Edit mode: the order already exists, so attachments upload immediately
        // (independent of Save), reusing the same interactive section as before.
        <div className="border-t border-line pt-4">
          <AttachmentsSection orderId={workOrder.id} attachments={workOrder.attachments ?? []} />
        </div>
      ) : null}

      <div className="flex items-center gap-3 pt-1">
        <Button type="submit" disabled={pending}>
          {pending
            ? t(isEdit ? 'action.saving' : 'action.creating')
            : t(isEdit ? 'action.save' : 'action.create')}
        </Button>
        <Link href={isEdit ? `/work-orders/${workOrder?.id}` : '/'} className={buttonVariants({ variant: 'ghost' })}>
          {t('action.cancel')}
        </Link>
      </div>
    </form>
  );
}

function Field({
  id,
  label,
  hint,
  error,
  children,
}: {
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
        {hint ? <span className="ml-1.5 font-normal text-steel">{hint}</span> : null}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}

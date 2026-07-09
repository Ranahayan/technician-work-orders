'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { ConfirmDialog } from '@/components/ui/confirm-dialog';
import { useToast } from '@/components/ui/toast';
import { t } from '@/lib/i18n';

/** Deletes a work order after an in-app confirmation, then returns to the list. */
export function DeleteButton({ id }: { id: string }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [pending, setPending] = useState(false);

  async function confirmDelete() {
    setPending(true);
    try {
      const response = await fetch(`/api/work-orders/${id}`, { method: 'DELETE' });
      // A 404 means it's already gone — treat that as success.
      if (!response.ok && response.status !== 404) {
        setPending(false);
        setOpen(false);
        toast(t('form.error.generic'), 'error');
        return;
      }
      toast(t('delete.success'), 'success');
      router.push('/'); // list is force-dynamic → refetches on navigation
    } catch {
      setPending(false);
      setOpen(false);
      toast(t('form.error.generic'), 'error');
    }
  }

  return (
    <>
      <Button variant="danger" onClick={() => setOpen(true)}>
        {t('action.delete')}
      </Button>
      <ConfirmDialog
        open={open}
        title={t('delete.title')}
        description={t('delete.confirm')}
        confirmLabel={t('action.delete')}
        destructive
        pending={pending}
        onConfirm={confirmDelete}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}

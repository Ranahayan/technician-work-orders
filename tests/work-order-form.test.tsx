import type { ReactNode } from 'react';

import { cleanup, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { WorkOrderForm } from '@/components/work-order-form';

// Router + Link stubs (no Next app context in the test environment).
const { push, refresh } = vi.hoisted(() => ({ push: vi.fn(), refresh: vi.fn() }));

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push, refresh }),
}));

vi.mock('next/link', async () => {
  const { createElement } = await import('react');
  return {
    default: ({ href, children, className }: { href: string; children?: ReactNode; className?: string }) =>
      createElement('a', { href, className }, children),
  };
});

beforeEach(() => {
  push.mockClear();
  refresh.mockClear();
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe('WorkOrderForm (create)', () => {
  it('shows a field error and does not submit when the title is too short', async () => {
    const user = userEvent.setup();
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response(null, { status: 201 }));
    render(<WorkOrderForm mode="create" />);

    await user.type(screen.getByLabelText('Title'), 'a');
    await user.click(screen.getByRole('button', { name: 'Create work order' }));

    expect(await screen.findByText(/at least 2 characters/i)).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
    expect(push).not.toHaveBeenCalled();
  });

  it('POSTs and navigates to the new work order on a valid submit', async () => {
    const user = userEvent.setup();
    const created = {
      id: 'abc-123',
      title: 'Fix pump',
      description: '',
      priority: 'High',
      status: 'Open',
      createdAt: '2026-07-08T00:00:00.000Z',
      updatedAt: '2026-07-08T00:00:00.000Z',
    };
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockResolvedValue(
      new Response(JSON.stringify(created), { status: 201, headers: { 'content-type': 'application/json' } }),
    );
    render(<WorkOrderForm mode="create" />);

    await user.type(screen.getByLabelText('Title'), 'Fix pump');
    await user.selectOptions(screen.getByLabelText('Priority'), 'High');
    await user.click(screen.getByRole('button', { name: 'Create work order' }));

    expect(fetchSpy).toHaveBeenCalledWith('/api/work-orders', expect.objectContaining({ method: 'POST' }));
    expect(push).toHaveBeenCalledWith('/work-orders/abc-123');
  });
});

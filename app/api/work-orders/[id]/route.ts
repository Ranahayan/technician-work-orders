import { NextResponse, type NextRequest } from 'next/server';

import { getById, remove, update } from '@/lib/data';
import { parseUpdateWorkOrder } from '@/lib/schema';
import { deleteOrderUploads } from '@/lib/uploads';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// In Next 16 dynamic route params are async and must be awaited.
type RouteContext = { params: Promise<{ id: string }> };

const notFound = () => NextResponse.json({ error: 'Work order not found' }, { status: 404 });

/** GET /api/work-orders/:id — a single work order, or 404. */
export async function GET(_request: NextRequest, { params }: RouteContext): Promise<Response> {
  const { id } = await params;
  const order = await getById(id);
  return order ? NextResponse.json(order) : notFound();
}

/**
 * PUT /api/work-orders/:id — update a work order.
 * `id` comes from the URL only. The request is validated first (400 on bad
 * input) before the record is looked up (404 if missing). `updatedAt` is
 * restamped server-side; concurrent edits are last-write-wins (documented).
 */
export async function PUT(request: NextRequest, { params }: RouteContext): Promise<Response> {
  const { id } = await params;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }

  const parsed = parseUpdateWorkOrder(body);
  if (!parsed.success) {
    return NextResponse.json({ errors: parsed.errors }, { status: 400 });
  }

  const updated = await update(id, parsed.data);
  return updated ? NextResponse.json(updated) : notFound();
}

/** DELETE /api/work-orders/:id — remove a work order; 204 on success, 404 if missing. */
export async function DELETE(_request: NextRequest, { params }: RouteContext): Promise<Response> {
  const { id } = await params;
  const removed = await remove(id);
  if (!removed) return notFound();
  await deleteOrderUploads(id); // clean up any attachment files
  return new NextResponse(null, { status: 204 });
}

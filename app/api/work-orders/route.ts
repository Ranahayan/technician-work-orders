import { NextResponse, type NextRequest } from 'next/server';

import { isStatus } from '@/lib/constants';
import { create, isSortKey, list, type WorkOrderFilter } from '@/lib/data';
import { parseCreateWorkOrder } from '@/lib/schema';

// The data module touches the filesystem, so this route must run on Node (never
// Edge). `force-dynamic` guarantees each request reads the current store rather
// than a cached response.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * GET /api/work-orders?status=&q=&sort=&dir=
 * Lists work orders, optionally filtered by status and/or a title search and
 * sorted. All options compose through the data module (the single source of
 * truth). Unrecognized `status`/`sort`/`dir` values are ignored, not errors.
 */
export async function GET(request: NextRequest): Promise<Response> {
  const { searchParams } = request.nextUrl;

  const filter: WorkOrderFilter = {};
  const statusParam = searchParams.get('status');
  if (statusParam && isStatus(statusParam)) filter.status = statusParam;
  const qParam = searchParams.get('q');
  if (qParam) filter.q = qParam;
  const sortParam = searchParams.get('sort');
  if (isSortKey(sortParam)) filter.sort = sortParam;
  const dirParam = searchParams.get('dir');
  if (dirParam === 'asc' || dirParam === 'desc') filter.dir = dirParam;

  const orders = await list(filter);
  return NextResponse.json(orders);
}

/**
 * POST /api/work-orders
 * Creates a work order. Returns 201 with the created record, or 400 with
 * field-level errors. `id`, timestamps, and `status` are server-assigned and
 * cannot be set by the client.
 */
export async function POST(request: NextRequest): Promise<Response> {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Request body must be valid JSON.' }, { status: 400 });
  }

  const parsed = parseCreateWorkOrder(body);
  if (!parsed.success) {
    return NextResponse.json({ errors: parsed.errors }, { status: 400 });
  }

  const order = await create(parsed.data);
  return NextResponse.json(order, { status: 201 });
}

import { randomUUID } from 'node:crypto';

import { NextResponse, type NextRequest } from 'next/server';

import { addAttachment, getById } from '@/lib/data';
import type { Attachment } from '@/lib/types';
import {
  MAX_ATTACHMENTS,
  MAX_FILE_SIZE,
  deleteStoredFile,
  isAllowedType,
  sanitizeFilename,
  saveFile,
} from '@/lib/uploads';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

// Reject grossly oversized bodies before buffering them into memory. The
// per-file/per-count limits below are authoritative; this is a cheap upfront
// guard (Content-Length can be absent/spoofed) against obvious memory-DoS.
const MAX_BODY_BYTES = MAX_FILE_SIZE * MAX_ATTACHMENTS + 1024 * 1024; // + multipart overhead

type RouteContext = { params: Promise<{ id: string }> };

/** POST /api/work-orders/:id/attachments — upload one or more files (multipart). */
export async function POST(request: NextRequest, { params }: RouteContext): Promise<Response> {
  const { id } = await params;

  const declaredLength = Number(request.headers.get('content-length'));
  if (Number.isFinite(declaredLength) && declaredLength > MAX_BODY_BYTES) {
    return NextResponse.json({ error: 'Upload too large.' }, { status: 413 });
  }

  const order = await getById(id);
  if (!order) return NextResponse.json({ error: 'Work order not found' }, { status: 404 });

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: 'Expected multipart form data.' }, { status: 400 });
  }

  const files = formData.getAll('file').filter((entry): entry is File => entry instanceof File && entry.size > 0);
  if (files.length === 0) {
    return NextResponse.json({ error: 'No file provided.' }, { status: 400 });
  }

  const existing = order.attachments?.length ?? 0;
  if (existing + files.length > MAX_ATTACHMENTS) {
    return NextResponse.json({ error: `At most ${MAX_ATTACHMENTS} attachments per work order.` }, { status: 400 });
  }

  // Validate every file before writing any, so a bad file doesn't leave partial state.
  for (const file of files) {
    if (!isAllowedType(file.type)) {
      return NextResponse.json({ error: `Unsupported file type: ${file.type || 'unknown'}.` }, { status: 400 });
    }
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `Each file must be under ${MAX_FILE_SIZE / (1024 * 1024)} MB.` },
        { status: 400 },
      );
    }
  }

  let updated = order;
  for (const file of files) {
    const storedName = await saveFile(id, file);
    const attachment: Attachment = {
      id: randomUUID(),
      filename: sanitizeFilename(file.name),
      storedName,
      contentType: file.type,
      size: file.size,
    };
    const result = await addAttachment(id, attachment);
    if (result.ok) {
      updated = result.order;
      continue;
    }
    // The atomic cap check (or a concurrent delete) rejected this file after it
    // was written — remove the orphan and surface the reason.
    await deleteStoredFile(id, storedName);
    return result.reason === 'not-found'
      ? NextResponse.json({ error: 'Work order not found' }, { status: 404 })
      : NextResponse.json({ error: `At most ${MAX_ATTACHMENTS} attachments per work order.` }, { status: 400 });
  }

  return NextResponse.json(updated, { status: 201 });
}

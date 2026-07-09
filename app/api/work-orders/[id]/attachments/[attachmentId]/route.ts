import { NextResponse, type NextRequest } from 'next/server';

import { getById, removeAttachment } from '@/lib/data';
import { IMAGE_TYPES, deleteStoredFile, readStoredFile } from '@/lib/uploads';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

type RouteContext = { params: Promise<{ id: string; attachmentId: string }> };

/**
 * GET /api/work-orders/:id/attachments/:attachmentId — stream the file.
 * Images are served inline (raster only — SVG is not an allowed type); everything
 * else is forced to download. `nosniff` + an encoded filename keep it safe.
 */
export async function GET(_request: NextRequest, { params }: RouteContext): Promise<Response> {
  const { id, attachmentId } = await params;
  const order = await getById(id);
  const attachment = order?.attachments?.find((item) => item.id === attachmentId);
  if (!attachment) return new NextResponse(null, { status: 404 });

  const data = await readStoredFile(id, attachment.storedName);
  if (!data) return new NextResponse(null, { status: 404 });

  const isImage = IMAGE_TYPES.has(attachment.contentType);
  const dispositionType = isImage ? 'inline' : 'attachment';
  const encodedName = encodeURIComponent(attachment.filename);

  return new NextResponse(new Uint8Array(data), {
    status: 200,
    headers: {
      'Content-Type': attachment.contentType,
      'Content-Disposition': `${dispositionType}; filename*=UTF-8''${encodedName}`,
      // Use the actual bytes read, not the recorded metadata, so the header can
      // never disagree with the body (a mismatch truncates/hangs the response).
      'Content-Length': String(data.byteLength),
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'private, max-age=3600',
    },
  });
}

/** DELETE /api/work-orders/:id/attachments/:attachmentId — remove metadata + file. */
export async function DELETE(_request: NextRequest, { params }: RouteContext): Promise<Response> {
  const { id, attachmentId } = await params;
  const result = await removeAttachment(id, attachmentId);
  if (!result) return new NextResponse(null, { status: 404 });
  await deleteStoredFile(id, result.attachment.storedName);
  return new NextResponse(null, { status: 204 });
}

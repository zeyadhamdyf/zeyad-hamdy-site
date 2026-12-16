import { blobs, blobsOn, vercelOn, vercelBlob } from '../../../../lib/contentstore';

export const dynamic = 'force-dynamic';

const TYPES = {
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
  gif: 'image/gif',
  svg: 'image/svg+xml',
};

export async function GET(req, ctx) {
  const params = await ctx.params;
  const name = String(params.name || '').replace(/[^a-zA-Z0-9._-]/g, '');
  if (!name) return new Response('not found', { status: 404 });
  try {
    if (!blobsOn() && vercelOn()) {
      const r = await vercelBlob('uploads/' + name);
      if (!r || !r.stream) return new Response('not found', { status: 404 });
      const ext2 = (name.split('.').pop() || '').toLowerCase();
      return new Response(r.stream, {
        headers: {
          'content-type': (r.blob && r.blob.contentType) || TYPES[ext2] || 'application/octet-stream',
          'cache-control': 'public, max-age=31536000, immutable',
        },
      });
    }
    const res = await blobs().getWithMetadata('uploads/' + name, { type: 'arrayBuffer' });
    if (!res || !res.data) return new Response('not found', { status: 404 });
    const ext = (name.split('.').pop() || '').toLowerCase();
    const type =
      (res.metadata && res.metadata.contentType) || TYPES[ext] || 'application/octet-stream';
    return new Response(res.data, {
      headers: {
        'content-type': type,
        'cache-control': 'public, max-age=31536000, immutable',
      },
    });
  } catch {
    return new Response('not found', { status: 404 });
  }
}

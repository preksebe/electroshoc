import { getOrderDoc } from '@/lib/orderDoc';
import { invoicePdf } from '@/lib/invoice';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req, { params }) {
  const { no } = await params;
  const k = new URL(req.url).searchParams.get('k');
  const r = await getOrderDoc(no, k);
  if (!r || !r.doc.invoice_no) return new Response('Factura nu a fost găsită.', { status: 404, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
  const bytes = await invoicePdf(r.doc);
  return new Response(Buffer.from(bytes), {
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': 'inline; filename="factura-' + r.doc.invoice_no + '.pdf"',
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex'
    }
  });
}

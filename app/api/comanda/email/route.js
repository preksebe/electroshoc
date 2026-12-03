import { getOrderDoc } from '@/lib/orderDoc';
import { invoicePdf } from '@/lib/invoice';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const lei = n => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' lei';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Trimite clientului emailul cu factura (prin Resend). Fără cheia RESEND_API_KEY nu trimite nimic.
export async function POST(req) {
  let body;
  try { body = await req.json(); } catch { return Response.json({ sent: false, reason: 'cerere greșită' }, { status: 400 }); }
  const r = await getOrderDoc(body?.no, body?.token);
  if (!r) return Response.json({ sent: false, reason: 'comanda nu există' }, { status: 404 });
  const o = r.doc;
  if (o.email_sent_at) return Response.json({ sent: true, already: true });
  const key = process.env.RESEND_API_KEY;
  if (!key) return Response.json({ sent: false, reason: 'trimiterea emailurilor nu e configurată încă' });

  const origin = new URL(req.url).origin;
  const link = origin + '/api/factura/' + encodeURIComponent(o.no) + '?k=' + body.token;
  const pdf = Buffer.from(await invoicePdf(o)).toString('base64');
  const rows = (o.items || []).map(i => `<tr><td style="padding:6px 0;border-bottom:1px solid #ccc">${i.qty} × ${esc(i.name)}</td><td style="padding:6px 0;border-bottom:1px solid #ccc;text-align:right;white-space:nowrap">${lei((i.unit_price + i.warranty_price) * i.qty)}</td></tr>`).join('');
  const html = `<div style="font-family:Arial,sans-serif;max-width:600px;color:#201e1d">
    <h2 style="margin:0 0 8px">Mulțumim pentru comandă!</h2>
    <p style="margin:0 0 16px">Comanda <strong>${esc(o.no)}</strong> a fost înregistrată. Factura este atașată acestui email.</p>
    <p style="margin:0 0 16px;padding:8px;background:#fff2ef;color:#ae1800;font-size:13px"><strong>Document de test, fără valoare fiscală.</strong></p>
    <table style="width:100%;border-collapse:collapse;font-size:14px">${rows}
      <tr><td style="padding:6px 0">Livrare</td><td style="padding:6px 0;text-align:right">${o.shipping ? lei(o.shipping) : 'Gratuit'}</td></tr>
      <tr><td style="padding:8px 0;font-weight:bold">Total</td><td style="padding:8px 0;text-align:right;font-weight:bold">${lei(o.total)}</td></tr></table>
    <p style="font-size:14px">${o.awb ? 'AWB: <strong>' + esc(o.awb) + '</strong> (test)' : 'Ridicare personală: te contactăm când comanda e gata.'}</p>
    <p style="font-size:14px"><a href="${link}" style="color:#ec3013">Deschide factura</a></p></div>`;

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: process.env.EMAIL_FROM || 'electroshoc.ro <onboarding@resend.dev>',
      to: [o.email],
      subject: 'Comanda ' + o.no + ' · factura ' + o.invoice_no,
      html,
      attachments: [{ filename: 'factura-' + o.invoice_no + '.pdf', content: pdf }]
    })
  });
  if (!res.ok) return Response.json({ sent: false, reason: 'serviciul de email a refuzat trimiterea (' + res.status + ')' });
  await r.sb.rpc('es_mark_emailed', { p_no: o.no, p_token: body.token });
  return Response.json({ sent: true });
}

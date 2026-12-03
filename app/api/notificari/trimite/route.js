import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const lei = n => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' lei';
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

// Trimite pe email notificările de reducere încă netrimise. O poate porni doar un admin conectat.
export async function POST(req) {
  const auth = req.headers.get('authorization') || '';
  if (!auth.startsWith('Bearer ')) return Response.json({ sent: 0, reason: 'neautorizat' }, { status: 401 });
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: auth } }
  });
  const { data: isAdmin } = await sb.rpc('es_is_admin');
  if (!isAdmin) return Response.json({ sent: 0, reason: 'neautorizat' }, { status: 403 });
  const { data: pending, error } = await sb.rpc('es_pending_notifications');
  if (error) return Response.json({ sent: 0, reason: error.message }, { status: 500 });
  if (!pending?.length) return Response.json({ sent: 0, pending: 0 });
  const key = process.env.RESEND_API_KEY;
  if (!key) return Response.json({ sent: 0, pending: pending.length, reason: 'trimiterea emailurilor nu e configurată încă' });

  const origin = new URL(req.url).origin;
  const done = [];
  for (const n of pending) {
    const url = origin + '/produs/' + n.product_id;
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + key, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM || 'electroshoc.ro <onboarding@resend.dev>',
        to: [n.email],
        subject: 'Reducere la un produs favorit: ' + n.product_name,
        html: `<div style="font-family:Arial,sans-serif;max-width:600px;color:#201e1d">
          <h2 style="margin:0 0 8px">Un produs de la favorite e la reducere</h2>
          <p style="font-size:16px;margin:0 0 16px"><strong>${esc(n.product_name)}</strong> costă acum <strong>${lei(n.new_price)}</strong> <s style="color:#7d7979">${lei(n.old_price)}</s>.</p>
          <p><a href="${url}" style="display:inline-block;background:#ec3013;color:#fff;padding:12px 16px;text-decoration:none;font-weight:bold">Vezi produsul</a></p>
          <p style="font-size:12px;color:#605d5d">Primești acest email pentru că ai salvat produsul la favorite pe electroshoc.ro.</p></div>`
      })
    });
    if (res.ok) done.push(n.id);
  }
  if (done.length) await sb.rpc('es_mark_notifications_emailed', { ids: done });
  return Response.json({ sent: done.length, pending: pending.length });
}

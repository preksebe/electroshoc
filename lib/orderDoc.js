import { createClient } from '@supabase/supabase-js';

// Citește comanda pe server, doar cu codul secret al comenzii (verificat în baza de date).
export async function getOrderDoc(no, token) {
  if (!no || !/^[0-9a-f-]{36}$/i.test(token || '')) return null;
  const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false }
  });
  const { data, error } = await sb.rpc('es_order_doc', { p_no: no, p_token: token });
  if (error || !data) return null;
  return { doc: data, sb };
}

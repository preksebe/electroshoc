import { createClient } from '@supabase/supabase-js';

// Cheia „publishable” e făcută să fie publică: protecția vine din regulile (RLS) din baza de date.
const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

export const supabase = createClient(url, key, {
  auth: { persistSession: true, autoRefreshToken: true, storageKey: 'electroshoc-auth' }
});

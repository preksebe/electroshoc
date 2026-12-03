'use client';
import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';

const Ctx = createContext(null);
export const useShop = () => useContext(Ctx);

const read = (k, d) => {
  try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; }
};
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export default function ShopProvider({ children }) {
  const [cart, setCart] = useState([]); // [{id, qty, w}]
  const [compare, setCompare] = useState([]); // [id]
  const [loaded, setLoaded] = useState(false);
  const [toast, setToast] = useState('');
  const [user, setUser] = useState(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const t = useRef();

  // Coșul și compararea sunt separate pe cont: fiecare cont (și vizitatorul neconectat) are listele lui.
  const owner = authReady ? (user?.id || 'vizitator') : null;
  const [loadedFor, setLoadedFor] = useState(null);
  useEffect(() => {
    if (!owner) return;
    setCart(read('es-cart:' + owner, []));
    setCompare(read('es-compare:' + owner, []));
    setLoadedFor(owner);
    setLoaded(true);
  }, [owner]);
  useEffect(() => { if (owner && loadedFor === owner) write('es-cart:' + owner, cart); }, [cart, owner, loadedFor]);
  useEffect(() => { if (owner && loadedFor === owner) write('es-compare:' + owner, compare); }, [compare, owner, loadedFor]);

  useEffect(() => {
    const check = async session => {
      const u = session?.user || null;
      setUser(u);
      if (u) {
        const { data } = await supabase.rpc('es_is_admin');
        setIsAdmin(!!data);
      } else setIsAdmin(false);
      setAuthReady(true);
    };
    supabase.auth.getSession().then(({ data }) => check(data.session));
    const { data: sub } = supabase.auth.onAuthStateChange((_e, session) => { setTimeout(() => check(session), 0); });
    return () => sub.subscription.unsubscribe();
  }, []);

  // Favorite și notificări de reducere: doar pentru clienții conectați (se țin în baza de date).
  const [favs, setFavs] = useState([]);
  const [unread, setUnread] = useState(0);
  const refreshNotes = useCallback(async () => {
    if (!user) { setUnread(0); return; }
    const { count } = await supabase.from('es_notifications').select('id', { count: 'exact', head: true }).is('read_at', null);
    setUnread(count || 0);
  }, [user]);
  useEffect(() => {
    if (!user) { setFavs([]); setUnread(0); return; }
    supabase.from('es_favorites').select('product_id').then(({ data }) => setFavs((data || []).map(r => r.product_id)));
    refreshNotes();
    const t2 = setInterval(refreshNotes, 60000);
    return () => clearInterval(t2);
  }, [user, refreshNotes]);

  const flash = useCallback(msg => {
    clearTimeout(t.current);
    setToast(msg);
    t.current = setTimeout(() => setToast(''), 2200);
  }, []);

  const addToCart = useCallback((p, qty = 1, w = 0) => {
    setCart(c => {
      const i = c.findIndex(l => l.id === p.id && l.w === w);
      if (i >= 0) return c.map((l, j) => (j === i ? { ...l, qty: Math.min(99, l.qty + qty) } : l));
      return [...c, { id: p.id, qty, w }];
    });
    flash(p.name + ' a fost adăugat în coș');
  }, [flash]);

  const toggleCompare = useCallback(id => {
    setCompare(c => {
      if (c.includes(id)) return c.filter(x => x !== id);
      if (c.length >= 3) { flash('Poți compara maximum 3 produse'); return c; }
      return [...c, id];
    });
  }, [flash]);

  const toggleFav = useCallback(async p => {
    if (!user) { flash('Intră în cont ca să salvezi produse la favorite'); return; }
    const on = favs.includes(p.id);
    setFavs(f => (on ? f.filter(x => x !== p.id) : [...f, p.id]));
    const { error } = on
      ? await supabase.from('es_favorites').delete().eq('user_id', user.id).eq('product_id', p.id)
      : await supabase.from('es_favorites').insert({ user_id: user.id, product_id: p.id });
    if (error) { setFavs(f => (on ? [...f, p.id] : f.filter(x => x !== p.id))); flash('Nu am putut salva favoritul'); return; }
    flash(on ? 'Scos de la favorite' : 'Adăugat la favorite. Te anunțăm dacă îi scade prețul.');
  }, [user, favs, flash]);

  const value = {
    favs, toggleFav, unread, refreshNotes,
    cart, setCart, compare, setCompare, addToCart, toggleCompare, toast, flash,
    cartCount: cart.reduce((a, l) => a + l.qty, 0), user, isAdmin, authReady, loaded
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

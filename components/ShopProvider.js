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

  const value = {
    cart, setCart, compare, setCompare, addToCart, toggleCompare, toast, flash,
    cartCount: cart.reduce((a, l) => a + l.qty, 0), user, isAdmin, authReady, loaded
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

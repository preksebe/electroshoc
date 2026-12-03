'use client';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { PRODUCT_COLS, wPrice } from '@/lib/catalog';
import { useShop } from './ShopProvider';

// Liniile coșului, cu prețurile actuale din baza de date (cele din browser nu contează la comandă).
export function useCartLines() {
  const { cart, setCart, loaded } = useShop();
  const [prods, setProds] = useState(null);
  const ids = [...new Set(cart.map(l => l.id))].sort().join(',');
  useEffect(() => {
    if (!loaded) return;
    if (!ids) { setProds([]); return; }
    supabase.from('es_products').select(PRODUCT_COLS).in('id', ids.split(',').map(Number)).then(({ data }) => setProds(data || []));
  }, [ids, loaded]);

  const lines = (prods || []).length || !cart.length
    ? cart.map((l, i) => {
        const p = (prods || []).find(x => x.id === l.id);
        if (!p) return null;
        const unit = p.price + wPrice(p.price, l.w);
        return { ...l, i, p, unit, line: unit * l.qty };
      }).filter(Boolean)
    : [];
  const update = (i, d) => setCart(c => c.map((l, j) => (j === i ? { ...l, qty: Math.max(1, Math.min(99, l.qty + d)) } : l)));
  const remove = i => setCart(c => c.filter((_, j) => j !== i));
  const subtotal = lines.reduce((a, l) => a + l.line, 0);
  return { lines, subtotal, update, remove, ready: prods !== null };
}

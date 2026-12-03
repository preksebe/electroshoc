'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useShop } from '@/components/ShopProvider';
import ProductImage from '@/components/ProductImage';
import { PRODUCT_COLS, SPEC_KEYS, catLabel, fmt, stockLabel } from '@/lib/catalog';

export default function Compare() {
  const { compare, toggleCompare, addToCart, loaded } = useShop();
  const [prods, setProds] = useState(null);
  const key = compare.join(',');
  useEffect(() => {
    if (!loaded) return;
    if (!key) { setProds([]); return; }
    supabase.from('es_products').select(PRODUCT_COLS).in('id', key.split(',').map(Number)).then(({ data }) => setProds(data || []));
  }, [key, loaded]);
  // Produsele comparate apar de la cel mai scump la cel mai ieftin.
  const cmp = compare.map(id => (prods || []).find(p => p.id === id)).filter(Boolean).sort((a, b) => b.price - a.price);
  const keys = [...new Set(cmp.flatMap(p => SPEC_KEYS[p.cat] || []))];
  const cols = '180px repeat(' + Math.max(1, cmp.length) + ', minmax(220px,1fr))';
  const rows = [
    ['Categorie', p => catLabel(p.cat)],
    ['Disponibilitate', p => stockLabel(p.stock)],
    ...keys.map(k => [k, p => p.specs?.[k] || '—'])
  ];
  return (
    <section className="pt6">
      <h1>Comparare produse</h1>
      {prods === null && <p className="muted">Se încarcă…</p>}
      {prods !== null && !cmp.length && (
        <div className="empty col">
          <span>Nu ai adăugat produse la comparare. Poți compara până la 3 produse.</span>
          <Link className="btn btn-primary" href="/produse">Vezi produsele</Link>
        </div>
      )}
      {!!cmp.length && (
        <div className="cmp">
          <div className="cmp-row head" style={{ gridTemplateColumns: cols }}>
            <div />
            {cmp.map(p => (
              <div key={p.id} className="cmp-cell col gap2">
                <div className="thumb wide"><ProductImage p={p} className="contain" /></div>
                <span className="kicker">{p.brand}</span>
                <Link href={'/produs/' + p.id} className="strong plink">{p.name}</Link>
                <span className="price">{fmt(p.price)}</span>
                <div className="row gap2 wrap-row">
                  <button className="btn btn-primary" onClick={() => addToCart(p, 1, 0)} disabled={p.stock === 0}>Adaugă în coș</button>
                  <button className="btn btn-ghost" onClick={() => toggleCompare(p.id)}>Elimină</button>
                </div>
              </div>
            ))}
          </div>
          {rows.map(([label, get]) => (
            <div key={label} className="cmp-row" style={{ gridTemplateColumns: cols }}>
              <div className="muted cmp-label">{label}</div>
              {cmp.map(p => <div key={p.id} className="cmp-cell strong">{get(p)}</div>)}
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useShop } from '@/components/ShopProvider';
import ProductCard from '@/components/ProductCard';
import ProductImage from '@/components/ProductImage';
import FavButton from '@/components/FavButton';
import { PRODUCT_COLS, SPEC_KEYS, W_LABELS, catLabel, discount, fmt, stockLabel, wPrice } from '@/lib/catalog';

export default function ProductPage() {
  const { id } = useParams();
  const { addToCart, toggleCompare, compare } = useShop();
  const [p, setP] = useState(undefined);
  const [similar, setSimilar] = useState([]);
  const [w, setW] = useState(0);
  const [qty, setQty] = useState(1);

  useEffect(() => {
    let alive = true;
    setP(undefined); setW(0); setQty(1);
    supabase.from('es_products').select(PRODUCT_COLS).eq('id', id).eq('status', 'Activ').maybeSingle().then(({ data }) => {
      if (!alive) return;
      setP(data || null);
      if (data) {
        supabase.rpc('es_view', { pid: data.id });
        supabase.from('es_products').select(PRODUCT_COLS).eq('cat', data.cat).eq('status', 'Activ').neq('id', data.id).then(({ data: s }) => {
          if (alive) setSimilar((s || []).sort((a, b) => Math.abs(a.price - data.price) - Math.abs(b.price - data.price)).slice(0, 4));
        });
      }
    });
    return () => { alive = false; };
  }, [id]);

  if (p === undefined) return <p className="muted pt8">Se încarcă produsul…</p>;
  if (p === null) return <div className="pt8"><h1>Produsul nu există</h1><Link className="btn btn-primary" href="/produse">Vezi produsele</Link></div>;

  const inCmp = compare.includes(p.id);
  const specs = (SPEC_KEYS[p.cat] || []).filter(k => p.specs?.[k]).map(k => [k, p.specs[k]]);
  return (
    <section className="pt4">
      <nav className="crumbs" aria-label="Navigare">
        <Link href="/">Acasă</Link><span>/</span>
        <Link href={'/produse?cat=' + p.cat}>{catLabel(p.cat)}</Link><span>/</span>
        <span className="cur">{p.name}</span>
      </nav>
      <div className="prod-top">
        <div className="prod-media">
          <div className="prod-photo"><ProductImage p={p} className="contain" /></div>
        </div>
        <div className="prod-info">
          <span className="kicker">{p.brand}</span>
          <h1 className="m0 balance">{p.name}</h1>
          <span className="muted small">{p.model ? 'Model ' + p.model + ' · ' : ''}{stockLabel(p.stock)}</span>
          <div className="row baseline gap3">
            <span className="price big">{fmt(p.price)}</span>
            {discount(p) && <><span className="old big">{fmt(p.old_price)}</span><span className="tag pcard-tag static">{discount(p)}</span></>}
          </div>
          {p.description && <p className="m0">{p.description}</p>}
          <div className="rule" />
          <fieldset className="fgroup">
            <legend><h6 className="m0">Garanție extinsă</h6></legend>
            {[0, 1, 2].map(i => (
              <label key={i} className="radio warr">
                <span className="row gap2 center"><input type="radio" name="warranty" checked={w === i} onChange={() => setW(i)} /><span className="dot" />{W_LABELS[i]}</span>
                <span className="strong">{i ? '+' + fmt(wPrice(p.price, i)) : 'inclus 2 ani'}</span>
              </label>
            ))}
          </fieldset>
          <div className="row gap2 wrap-row stretch">
            <div className="qty">
              <button className="btn btn-icon" aria-label="Scade cantitatea" onClick={() => setQty(q => Math.max(1, q - 1))}>−</button>
              <span aria-live="polite">{qty}</span>
              <button className="btn btn-icon" aria-label="Crește cantitatea" onClick={() => setQty(q => Math.min(Math.max(1, p.stock), q + 1))}>+</button>
            </div>
            <button className="btn btn-primary add-btn" onClick={() => addToCart(p, qty, w)} disabled={p.stock === 0}>
              Adaugă în coș <span>{fmt((p.price + wPrice(p.price, w)) * qty)}</span>
            </button>
            <button className="btn btn-secondary" onClick={() => toggleCompare(p.id)}>{inCmp ? '✓ În comparare' : '+ Compară'}</button>
            <FavButton p={p} className="fav-box" />
          </div>
          <span className="muted small">Plată ramburs sau transfer bancar · Livrare la adresă sau ridicare personală</span>
        </div>
      </div>
      <div className="prod-bottom">
        <div className="prod-specs">
          <h3>Specificații tehnice</h3>
          <div className="specs">
            {specs.length ? specs.map(([k, v]) => <div key={k} className="spec-row"><span className="muted">{k}</span><span className="strong">{v}</span></div>)
              : <p className="muted pt4">Specificațiile vor fi adăugate în curând.</p>}
          </div>
        </div>
        <div className="prod-reviews">
          <h3>Recenzii</h3>
          <p className="muted">Acest produs nu are încă recenzii.</p>
        </div>
      </div>
      {!!similar.length && (
        <div className="pt8">
          <h2>Produse similare</h2>
          <div className="grid-cards">{similar.map(s => <ProductCard key={s.id} p={s} />)}</div>
        </div>
      )}
    </section>
  );
}

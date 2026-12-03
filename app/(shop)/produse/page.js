'use client';
import { Suspense, useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import ProductCard from '@/components/ProductCard';
import { useProducts } from '@/components/useProducts';
import { CATS, fmt } from '@/lib/catalog';

const CHOICES = [{ id: 'all', label: 'Toate' }, ...CATS, { id: 'deals', label: 'Reduceri' }];

function List() {
  const sp = useSearchParams();
  const router = useRouter();
  const { products, error } = useProducts();
  const cat = sp.get('cat') || 'all';
  const q = (sp.get('q') || '').trim();
  const [brands, setBrands] = useState([]);
  const [maxPrice, setMaxPrice] = useState(null);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState('pop');
  useEffect(() => { setBrands([]); }, [cat]);

  const P = products || [];
  const priceLimit = Math.max(200, Math.ceil(Math.max(0, ...P.map(p => p.price)) / 100) * 100);
  const mp = maxPrice ?? priceLimit;
  const inCat = P.filter(p => (cat === 'all' ? true : cat === 'deals' ? p.old_price && p.old_price > p.price : p.cat === cat));
  const ql = q.toLowerCase();
  const list = useMemo(() => {
    const l = inCat.filter(p => (!brands.length || brands.includes(p.brand)) && p.price <= mp && (!inStockOnly || p.stock > 0) &&
      (!ql || (p.name + ' ' + p.brand + ' ' + (p.model || '')).toLowerCase().includes(ql)));
    return l.sort((a, b) => (sort === 'asc' ? a.price - b.price : sort === 'desc' ? b.price - a.price : b.views - a.views || a.id - b.id));
  }, [inCat, brands, mp, inStockOnly, ql, sort]);
  const brandList = [...new Set(inCat.map(p => p.brand))].sort();
  const setCat = id => router.push('/produse?cat=' + id + (q ? '&q=' + encodeURIComponent(q) : ''));
  const title = q ? 'Rezultate pentru „' + q + '”' : cat === 'all' ? 'Toate produsele' : CHOICES.find(c => c.id === cat)?.label;

  return (
    <section className="list">
      <aside className="filters">
        <fieldset className="fgroup">
          <legend><h6 className="m0">Categorie</h6></legend>
          {CHOICES.map(c => (
            <label key={c.id} className="radio"><input type="radio" name="cat" checked={cat === c.id} onChange={() => setCat(c.id)} /><span className="dot" />{c.label}</label>
          ))}
        </fieldset>
        <div className="rule" />
        <fieldset className="fgroup">
          <legend><h6 className="m0">Brand</h6></legend>
          {brandList.map(b => (
            <label key={b} className="check"><input type="checkbox" checked={brands.includes(b)} onChange={() => setBrands(s => (s.includes(b) ? s.filter(x => x !== b) : [...s, b]))} />{b}</label>
          ))}
        </fieldset>
        <div className="rule" />
        <div className="fgroup">
          <label htmlFor="pmax"><h6 className="m0">Preț maxim</h6></label>
          <input id="pmax" type="range" min="200" max={priceLimit} step="100" value={mp} onChange={e => setMaxPrice(+e.target.value)} className="range" />
          <span className="strong small">până la {fmt(mp)}</span>
        </div>
        <div className="rule" />
        <label className="check"><input type="checkbox" checked={inStockOnly} onChange={() => setInStockOnly(v => !v)} />Doar în stoc</label>
        <button className="btn btn-secondary" onClick={() => { setBrands([]); setMaxPrice(null); setInStockOnly(false); router.push('/produse'); }}>Resetează filtrele</button>
      </aside>
      <div className="list-main">
        <div className="row between wrap-row end gap4 mb4">
          <div>
            <h1 className="m0">{title}</h1>
            <span className="muted small">{list.length} produse</span>
          </div>
          <div className="seg" role="radiogroup" aria-label="Sortare">
            {[['pop', 'Populare'], ['asc', 'Preț ↑'], ['desc', 'Preț ↓']].map(([id, label]) => (
              <label key={id} className="seg-opt"><input type="radio" name="sort" checked={sort === id} onChange={() => setSort(id)} />{label}</label>
            ))}
          </div>
        </div>
        {error && <p>{error}</p>}
        {!products && <p className="muted">Se încarcă produsele…</p>}
        {products && !list.length && <div className="empty">Niciun produs nu corespunde filtrelor.</div>}
        <div className="grid-cards narrow">{list.map(p => <ProductCard key={p.id} p={p} />)}</div>
      </div>
    </section>
  );
}

export default function Page() {
  return <Suspense fallback={<p className="muted pt8">Se încarcă…</p>}><List /></Suspense>;
}

'use client';
import Link from 'next/link';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useShop } from '@/components/ShopProvider';
import { Toast } from '@/components/Overlays';
import ProductImage from '@/components/ProductImage';
import { CATS, PRODUCT_COLS, SPEC_KEYS, catLabel, fmt, num } from '@/lib/catalog';

const STATUSES = ['Nouă', 'În procesare', 'Expediată', 'Livrată', 'Returnată', 'Anulată'];
const ST_COLOR = { 'Nouă': 'var(--color-accent-700)', 'Returnată': 'var(--color-accent-800)', 'Livrată': 'var(--color-neutral-700)', 'Anulată': 'var(--color-neutral-700)' };
const pct = x => (isFinite(x) ? (x * 100).toFixed(1).replace('.', ',') + '%' : '—');
const MONTHS = ['ian', 'feb', 'mar', 'apr', 'mai', 'iun', 'iul', 'aug', 'sep', 'oct', 'noi', 'dec'];
const counts = o => o.status !== 'Anulată' && o.status !== 'Returnată';

function Dashboard({ products, orders }) {
  const [period, setPeriod] = useState('30');
  const now = new Date();
  const days = period === '7' ? 7 : period === '30' ? 30 : 365;
  const start = new Date(now); start.setHours(0, 0, 0, 0); start.setDate(start.getDate() - days + 1);
  const prevStart = new Date(start); prevStart.setDate(prevStart.getDate() - days);
  const inP = o => new Date(o.created_at) >= start;
  const inPrev = o => { const d = new Date(o.created_at); return d >= prevStart && d < start; };
  const stats = list => {
    const ok = list.filter(counts);
    const revenue = ok.reduce((a, o) => a + o.total, 0);
    const units = ok.reduce((a, o) => a + o.es_order_items.reduce((b, i) => b + i.qty, 0), 0);
    const ret = list.filter(o => o.status === 'Returnată').length;
    return { revenue, units, ret, n: list.length };
  };
  const cur = stats(orders.filter(inP)), prev = stats(orders.filter(inPrev));
  const delta = (a, b) => (b ? (a >= b ? '+' : '−') + Math.abs(((a - b) / b) * 100).toFixed(1).replace('.', ',') + '%' : '—');
  const totViews = products.reduce((a, p) => a + p.views, 0);
  const allUnits = stats(orders).units;

  let series;
  if (period === '12') {
    series = Array.from({ length: 12 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1);
      const v = orders.filter(counts).filter(o => { const c = new Date(o.created_at); return c.getFullYear() === d.getFullYear() && c.getMonth() === d.getMonth(); }).reduce((a, o) => a + o.total, 0);
      return { v, label: MONTHS[d.getMonth()] };
    });
  } else {
    series = Array.from({ length: days }, (_, i) => {
      const d = new Date(start); d.setDate(d.getDate() + i);
      const v = orders.filter(counts).filter(o => new Date(o.created_at).toDateString() === d.toDateString()).reduce((a, o) => a + o.total, 0);
      return { v, label: d.getDate() + '.' + (d.getMonth() + 1) };
    });
  }
  const max = Math.max(1, ...series.map(s => s.v));
  const every = series.length > 12 ? 5 : 1;

  const sold = {};
  orders.filter(counts).forEach(o => o.es_order_items.forEach(i => {
    const k = i.product_id ?? i.name;
    sold[k] = sold[k] || { name: i.name, units: 0, revenue: 0, pid: i.product_id };
    sold[k].units += i.qty; sold[k].revenue += (i.unit_price + i.warranty_price) * i.qty;
  }));
  const top = Object.values(sold).sort((a, b) => b.units - a.units).slice(0, 6);
  const returned = {};
  orders.filter(o => o.status === 'Returnată').forEach(o => o.es_order_items.forEach(i => { returned[i.name] = (returned[i.name] || 0) + i.qty; }));
  const retTop = Object.entries(returned).sort((a, b) => b[1] - a[1]).slice(0, 3);
  const retUnits = Object.values(returned).reduce((a, b) => a + b, 0);
  const ordersByP = {};
  orders.filter(counts).forEach(o => o.es_order_items.forEach(i => { if (i.product_id) ordersByP[i.product_id] = (ordersByP[i.product_id] || 0) + 1; }));
  const byViews = products.slice().sort((a, b) => b.views - a.views);
  const maxV = Math.max(1, byViews[0]?.views || 0);
  const convs = products.map(p => (p.views ? (ordersByP[p.id] || 0) / p.views : 0));
  const maxC = Math.max(0.0001, ...convs);

  const kpis = [
    ['Venit', fmt(cur.revenue), delta(cur.revenue, prev.revenue)],
    ['Produse vândute', num(cur.units), delta(cur.units, prev.units)],
    ['Comenzi', num(cur.n), delta(cur.n, prev.n)],
    ['Rată de retur', cur.n ? pct(cur.ret / cur.n) : '—', '']
  ];

  return (
    <section>
      <div className="adm-head">
        <div><span className="kicker big">Statistici</span><h1 className="m0">Dashboard</h1></div>
        <div className="seg" role="radiogroup" aria-label="Perioadă">
          {[['7', '7 zile'], ['30', '30 zile'], ['12', '12 luni']].map(([id, l]) => (
            <label key={id} className="seg-opt"><input type="radio" name="period" checked={period === id} onChange={() => setPeriod(id)} />{l}</label>
          ))}
        </div>
      </div>
      {!orders.length && <div className="ok mt4">Nu există încă nicio comandă. Cifrele de mai jos se completează singure din comenzile reale.</div>}
      <div className="kpis">
        {kpis.map(([l, v, d]) => (
          <div key={l} className="kpi">
            <span className="kicker muted-k">{l}</span>
            <span className="kpi-v">{v}</span>
            {d && <span className="small strong">{d} <span className="muted normal">vs. perioada anterioară</span></span>}
          </div>
        ))}
      </div>
      <div className="adm-block">
        <div className="row between baseline gap4 mb4"><h3 className="m0">Vânzări și venit</h3><span className="muted small">Maxim {fmt(series.reduce((a, s) => Math.max(a, s.v), 0))} · medie {fmt(series.reduce((a, s) => a + s.v, 0) / series.length)}</span></div>
        <div className="bars">{series.map((s, i) => <div key={i} title={s.label + ': ' + fmt(s.v)} style={{ height: Math.max(1, Math.round((s.v / max) * 100)) + '%', background: i === series.length - 1 ? 'var(--color-accent)' : 'var(--color-text)' }} />)}</div>
        <div className="bar-labels">{series.map((s, i) => <span key={i}>{i % every === 0 ? s.label : ''}</span>)}</div>
      </div>
      <div className="adm-split">
        <div className="adm-l">
          <h3>Top produse vândute</h3>
          <div className="tbl-head g-top"><span>#</span><span>Produs</span><span className="r">Buc.</span><span className="r">Venit</span></div>
          {!top.length && <p className="muted pt4">Fără vânzări încă.</p>}
          {top.map((t, i) => (
            <div key={t.name} className="tbl-row g-top">
              <span className="strong acc">{i + 1}</span>
              <div className="col gap-xxs min0"><span className="ell">{t.name}</span><div className="meter"><div style={{ width: Math.round((t.units / top[0].units) * 100) + '%' }} /></div></div>
              <span className="r strong">{t.units}</span><span className="r">{fmt(t.revenue)}</span>
            </div>
          ))}
        </div>
        <div className="adm-r">
          <h3>Retururi</h3>
          <div className="ret-box">
            <div><div className="ret-v">{retUnits}</div><span className="muted small">produse returnate</span></div>
            <div><div className="ret-v">{allUnits ? pct(retUnits / (allUnits + retUnits)) : '—'}</div><span className="muted small">rată de retur</span></div>
          </div>
          <h6 className="mt4">Cele mai returnate</h6>
          {!retTop.length && <p className="muted small">Niciun retur.</p>}
          {retTop.map(([n, c]) => <div key={n} className="row between sum-line"><span>{n}</span><span className="strong nowrap">{c} retururi</span></div>)}
          <p className="muted small mt4">Motivele retururilor nu sunt înregistrate încă în comenzi.</p>
        </div>
      </div>
      <div className="pt6">
        <div className="row between baseline gap4"><h3>Vizualizări vs. comenzi</h3><span className="muted small">Toate produsele · de la lansare</span></div>
        <div className="tscroll"><div style={{ minWidth: 720 }}>
          <div className="tbl-head g-conv"><span>Produs</span><span className="r">Vizualizări</span><span className="r">Comenzi</span><span className="r">Conversie</span><span>Comparativ</span></div>
          {byViews.map(p => {
            const c = p.views ? (ordersByP[p.id] || 0) / p.views : 0;
            return (
              <div key={p.id} className="tbl-row g-conv">
                <span className="ell">{p.name}</span><span className="r">{num(p.views)}</span><span className="r">{ordersByP[p.id] || 0}</span>
                <span className="r strong">{p.views ? pct(c) : '—'}</span>
                <div className="col gap-xxs"><div className="mbar n" style={{ width: Math.round((p.views / maxV) * 100) + '%' }} /><div className="mbar a" style={{ width: Math.round((c / maxC) * 100) + '%' }} /></div>
              </div>
            );
          })}
        </div></div>
      </div>
    </section>
  );
}

function Products({ products, onEdit, onNew }) {
  const [q, setQ] = useState('');
  const [cat, setCat] = useState('all');
  const ql = q.trim().toLowerCase();
  const rows = products.filter(p => (cat === 'all' || p.cat === cat) && (!ql || (p.name + ' ' + p.brand).toLowerCase().includes(ql)));
  return (
    <section>
      <div className="adm-head">
        <div><span className="kicker big">Catalog</span><h1 className="m0">Produse <span className="muted normal">{products.length}</span></h1></div>
        <button className="btn btn-primary wide-btn" onClick={onNew}>Adaugă produs <span>+</span></button>
      </div>
      <div className="row wrap-row gap3 bar-under">
        <label htmlFor="pq" className="sr-only">Caută</label>
        <input id="pq" className="input mw320" placeholder="Caută după nume sau brand" value={q} onChange={e => setQ(e.target.value)} />
        <div className="seg" role="radiogroup" aria-label="Categorie">
          {[{ id: 'all', label: 'Toate' }, ...CATS].map(c => <label key={c.id} className="seg-opt"><input type="radio" name="pcat" checked={cat === c.id} onChange={() => setCat(c.id)} />{c.label}</label>)}
        </div>
      </div>
      <div className="tscroll"><div style={{ minWidth: 900 }}>
        <div className="tbl-head g-prod"><span /><span>Produs</span><span>Categorie</span><span className="r">Preț</span><span className="r">Stoc</span><span className="r">Vizualiz.</span><span>Status</span><span /></div>
        {rows.map(p => (
          <div key={p.id} className="tbl-row g-prod">
            <div className="thumb48"><ProductImage p={p} className="contain" /></div>
            <div className="col min0"><button className="linkish ell" onClick={() => onEdit(p)}>{p.name}</button><span className="muted xsmall">{p.brand} · SKU ES-{p.id}</span></div>
            <span>{catLabel(p.cat)}</span>
            <span className="r strong">{fmt(p.price)}</span>
            <span className="r strong" style={{ color: p.stock <= p.threshold ? 'var(--color-accent-700)' : undefined }}>{p.stock}</span>
            <span className="r">{num(p.views)}</span>
            <span><span className="tag" style={{ background: p.status === 'Activ' ? 'var(--color-neutral-200)' : 'transparent' }}>{p.status}</span></span>
            <div className="row end"><button className="btn btn-secondary sm" onClick={() => onEdit(p)}>Editează</button></div>
          </div>
        ))}
      </div></div>
    </section>
  );
}

function Edit({ product, onDone, flash }) {
  const blank = { name: '', brand: '', model: '', cat: 'tv', price: '', old_price: '', stock: 0, threshold: 3, description: '', status: 'Ciornă', specs: {}, image_url: '', image_source: '' };
  const [d, setD] = useState(product ? { ...blank, ...product, old_price: product.old_price ?? '', image_url: product.image_url ?? '', image_source: product.image_source ?? '', model: product.model ?? '' } : blank);
  const [ask, setAsk] = useState(false);
  const [pctOff, setPctOff] = useState('');
  const [err, setErr] = useState('');
  const set = (k, n) => e => setD(s => ({ ...s, [k]: n ? (e.target.value === '' ? '' : +e.target.value) : e.target.value }));
  const disc = d.old_price && d.price && +d.old_price > +d.price ? 'Reducere afișată în magazin: −' + Math.round((1 - d.price / d.old_price) * 100) + '%' : 'Lasă gol dacă produsul nu e la reducere.';
  const save = async () => {
    setErr('');
    const row = {
      name: d.name.trim(), brand: d.brand.trim(), model: d.model.trim() || null, cat: d.cat, price: +d.price || 0,
      old_price: d.old_price === '' ? null : +d.old_price, stock: Math.max(0, +d.stock || 0), threshold: Math.max(0, +d.threshold || 0),
      description: d.description, status: d.status, image_url: d.image_url.trim() || null, image_source: d.image_source.trim() || null,
      specs: Object.fromEntries((SPEC_KEYS[d.cat] || []).map(k => [k, d.specs?.[k] || '']).filter(([, v]) => v)), updated_at: new Date().toISOString()
    };
    const { error } = product ? await supabase.from('es_products').update(row).eq('id', product.id) : await supabase.from('es_products').insert(row);
    if (error) { setErr(error.message); return; }
    // Dacă prețul a scăzut, baza de date a creat notificările; acum le trimitem și pe email.
    if (product && row.price < product.price) {
      const { data: s } = await supabase.auth.getSession();
      const r = await fetch('/api/notificari/trimite', { method: 'POST', headers: { Authorization: 'Bearer ' + s.session?.access_token } })
        .then(x => x.json()).catch(() => null);
      flash(r?.sent ? 'Produs salvat. Am anunțat pe email ' + r.sent + ' clienți.' : r?.pending ? 'Produs salvat. Clienții au fost anunțați pe site (emailul nu e configurat încă).' : 'Produs salvat');
    } else flash('Produs salvat');
    onDone(true);
  };
  const del = async () => {
    const { error } = await supabase.from('es_products').delete().eq('id', product.id);
    if (error) { setErr(error.message); setAsk(false); return; }
    flash('Produs șters'); onDone(true);
  };
  const F = (id, label, k, type = 'text', n) => (
    <div className="field"><label htmlFor={id}>{label}</label><input id={id} className="input" type={type} value={d[k]} onChange={set(k, n)} /></div>
  );
  return (
    <section>
      <div className="adm-head">
        <div><button className="linkish kicker big" onClick={() => onDone(false)}>← Produse</button><h1 className="m0">{product ? product.name : 'Produs nou'}</h1></div>
        <div className="row gap2">
          {product && <button className="btn btn-ghost" onClick={() => setAsk(true)}>Șterge</button>}
          <button className="btn btn-secondary" onClick={() => onDone(false)}>Anulează</button>
          <button className="btn btn-primary between mw160" onClick={save} disabled={!d.name || !d.price || !d.brand}>Salvează <span>✓</span></button>
        </div>
      </div>
      {err && <div className="err mt4" role="alert">{err}</div>}
      <div className="edit-grid">
        <div className="edit-l">
          <h6 className="m0">Informații generale</h6>
          {F('nm', 'Nume produs', 'name')}
          <div className="g2">
            {F('br', 'Brand', 'brand')}
            <div className="field"><label htmlFor="ct">Categorie</label>
              <select id="ct" className="input" value={d.cat} onChange={set('cat')}>{CATS.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select>
            </div>
          </div>
          {F('md', 'Model', 'model')}
          <div className="field"><label htmlFor="ds">Descriere</label><textarea id="ds" className="input" value={d.description} onChange={set('description')} /></div>
          <div className="rule" />
          <h6 className="m0">Specificații tehnice</h6>
          <div className="spec-fields">
            {(SPEC_KEYS[d.cat] || []).map((k, i) => (
              <div key={k} className="field"><label htmlFor={'sp' + i}>{k}</label>
                <input id={'sp' + i} className="input" value={d.specs?.[k] || ''} onChange={e => { const v = e.target.value; setD(s => ({ ...s, specs: { ...s.specs, [k]: v } })); }} /></div>
            ))}
          </div>
          <div className="rule" />
          <h6 className="m0">Imagine</h6>
          <div className="g-img">
            <div className="thumb wide"><ProductImage p={{ image_url: d.image_url, name: d.name }} className="contain" /></div>
            <div className="col gap3">
              {F('iu', 'Link imagine (https://…)', 'image_url', 'url')}
              {F('is', 'Sursa imaginii', 'image_source', 'url')}
            </div>
          </div>
        </div>
        <div className="edit-r">
          <h6 className="m0">Status</h6>
          <div className="seg" role="radiogroup" aria-label="Status">
            {['Activ', 'Ciornă'].map(x => <label key={x} className="seg-opt"><input type="radio" name="st" checked={d.status === x} onChange={() => setD(s => ({ ...s, status: x }))} />{x}</label>)}
          </div>
          <div className="rule" />
          <h6 className="m0">Preț</h6>
          {F('pr', 'Preț de vânzare (lei)', 'price', 'number', 1)}
          <div className="field"><label htmlFor="op">Preț vechi, pentru reducere (lei)</label><input id="op" className="input" type="number" placeholder="Fără reducere" value={d.old_price} onChange={set('old_price', 1)} /></div>
          <span className="muted small">{disc}</span>
          <div className="field">
            <label htmlFor="pc">Aplică reducere (%)</label>
            <div className="row gap2">
              <input id="pc" className="input" type="number" min="1" max="90" value={pctOff} onChange={e => setPctOff(e.target.value)} placeholder="ex. 10" />
              <button className="btn btn-secondary" type="button" disabled={!(+pctOff > 0 && +pctOff < 100) || !(+(d.old_price || d.price) > 0)}
                onClick={() => { const base = +(d.old_price || d.price); setD(s => ({ ...s, old_price: base, price: Math.round(base * (1 - pctOff / 100)) })); setPctOff(''); }}>Aplică</button>
            </div>
          </div>
          {d.old_price !== '' && d.old_price != null && (
            <button className="btn btn-ghost self-start" type="button" onClick={() => setD(s => ({ ...s, price: +s.old_price, old_price: '' }))}>Scoate reducerea</button>
          )}
          <span className="muted xsmall">Reducerea apare în magazin după ce apeși „Salvează”.</span>
          <div className="rule" />
          <h6 className="m0">Stoc</h6>
          <div className="g2">{F('sk', 'Bucăți în stoc', 'stock', 'number', 1)}{F('th', 'Prag stoc scăzut', 'threshold', 'number', 1)}</div>
          {product && (<>
            <div className="rule" />
            <h6 className="m0">Performanță</h6>
            <div className="perf"><div><div className="perf-v">{num(product.views)}</div><span className="muted xsmall">vizualizări de la lansare</span></div></div>
          </>)}
        </div>
      </div>
      {ask && (
        <div className="dialog-backdrop" style={{ zIndex: 40 }}>
          <div className="dialog" role="dialog" aria-modal="true" aria-labelledby="dt">
            <div className="dialog-title" id="dt">Ștergi produsul?</div>
            <div className="dialog-body">{d.name} va fi eliminat din catalog. Comenzile existente nu sunt afectate.</div>
            <div className="dialog-actions"><button className="btn btn-secondary" onClick={() => setAsk(false)}>Anulează</button><button className="btn btn-primary" onClick={del}>Șterge produsul</button></div>
          </div>
        </div>
      )}
    </section>
  );
}

function Orders({ orders, reload, flash }) {
  const [filter, setFilter] = useState('Toate');
  const [open, setOpen] = useState(null);
  const rows = orders.filter(o => filter === 'Toate' || o.status === filter);
  const setStatus = async (o, v) => {
    const { error } = await supabase.from('es_orders').update({ status: v }).eq('id', o.id);
    if (error) { flash('Eroare: ' + error.message); return; }
    flash(o.no + ': ' + v); reload();
  };
  return (
    <section>
      <div className="adm-head"><div><span className="kicker big">Vânzări</span><h1 className="m0">Comenzi</h1></div></div>
      <div className="otabs">
        {['Toate', ...STATUSES].map(t => (
          <button key={t} className="otab" onClick={() => setFilter(t)} style={{ borderBottomColor: filter === t ? 'var(--color-accent)' : 'transparent' }}>
            <span className="otab-n">{t === 'Toate' ? orders.length : orders.filter(o => o.status === t).length}</span><span className="small">{t}</span>
          </button>
        ))}
      </div>
      {!rows.length && <p className="muted pt4">Nicio comandă aici.</p>}
      <div className="tscroll"><div style={{ minWidth: 980 }}>
        {!!rows.length && <div className="tbl-head g-ord"><span>Nr.</span><span>Data</span><span>Client</span><span>Produse</span><span className="r">Total</span><span>Plată</span><span>Livrare</span><span>Status</span></div>}
        {rows.map(o => (
          <div key={o.id}>
            <div className="tbl-row g-ord">
              <div className="col gap-xxs">
                <span className="strong">{o.no}</span>
                <button className="linkish acc xsmall strong" onClick={() => setOpen(open === o.id ? null : o.id)} aria-expanded={open === o.id}>{open === o.id ? 'Ascunde ▲' : 'Detalii ▼'}</button>
              </div>
              <span className="muted">{new Date(o.created_at).toLocaleDateString('ro-RO', { day: 'numeric', month: 'short' })}</span>
              <div className="col min0"><span className="ell">{o.name}</span><span className="muted xsmall">{o.delivery === 'ridicare' ? 'Ridicare' : o.city}</span></div>
              <ul className="order-items">
                {o.es_order_items.map(i => (
                  <li key={i.id}><span className="strong">{i.qty} ×</span> {i.name}{i.warranty ? <span className="muted xsmall"> · +{i.warranty} {i.warranty === 1 ? 'an' : 'ani'} garanție</span> : null}</li>
                ))}
              </ul>
              <span className="r strong">{fmt(o.total)}</span>
              <span>{o.payment === 'ramburs' ? 'Ramburs' : 'Transfer'}</span>
              <div className="col gap-xxs"><span>{o.delivery === 'ridicare' ? 'Ridicare' : 'Curier'}</span>{o.awb && <span className="muted xsmall">{o.awb}</span>}</div>
              <select className="input status-sel" aria-label={'Status ' + o.no} value={o.status} onChange={e => setStatus(o, e.target.value)} style={{ color: ST_COLOR[o.status] || 'var(--color-text)' }}>
                {STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
            {open === o.id && (
              <div className="order-detail">
                <div className="od-col">
                  <h6 className="m0">Client</h6>
                  <span className="strong">{o.name}</span>
                  <span>Telefon: <a href={'tel:' + o.phone}>{o.phone}</a></span>
                  <span>Email: <a href={'mailto:' + o.email}>{o.email}</a></span>
                  <span>{o.delivery === 'adresa' ? 'Adresă: ' + [o.address, o.city, o.county, o.zip].filter(Boolean).join(', ') : 'Ridicare personală'}</span>
                  <span>Plată: {o.payment === 'ramburs' ? 'Ramburs' : 'Transfer bancar'} · plasată {new Date(o.created_at).toLocaleString('ro-RO', { dateStyle: 'medium', timeStyle: 'short' })}</span>
                  <h6 className="m0 mt3">Documente (test)</h6>
                  {o.invoice_no
                    ? <span>Factura <a className="strong" href={'/api/factura/' + encodeURIComponent(o.no) + '?k=' + o.view_token} target="_blank" rel="noopener">{o.invoice_no} (PDF)</a> · {o.email_sent_at ? 'trimisă pe email' : 'netrimisă pe email'}</span>
                    : <span className="muted">Fără factură (comandă dinainte de facturare)</span>}
                  <span>{o.awb ? 'AWB ' + o.awb + ' · ' + (o.courier || '') : o.delivery === 'ridicare' ? 'Fără AWB: ridicare personală' : 'Fără AWB'}</span>
                </div>
                <div className="od-col">
                  <h6 className="m0">Produse</h6>
                  {o.es_order_items.map(i => (
                    <div key={i.id} className="od-line">
                      <span>{i.qty} × {i.name}{i.warranty ? ' (+' + i.warranty + (i.warranty === 1 ? ' an' : ' ani') + ' garanție, ' + fmt(i.warranty_price) + '/buc)' : ''}</span>
                      <span className="strong nowrap">{fmt((i.unit_price + i.warranty_price) * i.qty)}</span>
                    </div>
                  ))}
                  <div className="od-line"><span>Livrare</span><span className="nowrap">{o.shipping ? fmt(o.shipping) : 'Gratuit'}</span></div>
                  <div className="od-line total"><span>Total</span><span className="nowrap">{fmt(o.total)}</span></div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div></div>
    </section>
  );
}

function Stock({ products, reload, flash }) {
  const [lowOnly, setLowOnly] = useState(false);
  const out = products.filter(p => p.stock === 0).length, low = products.filter(p => p.stock > 0 && p.stock <= p.threshold).length;
  const adj = async (p, n) => {
    const v = Math.max(0, p.stock + n);
    const { error } = await supabase.from('es_products').update({ stock: v, updated_at: new Date().toISOString() }).eq('id', p.id);
    if (error) { flash('Eroare: ' + error.message); return; }
    if (n === 10) flash(p.name + ': +10 bucăți');
    reload();
  };
  const rows = products.filter(p => !lowOnly || p.stock <= p.threshold).sort((a, b) => a.stock / Math.max(1, a.threshold) - b.stock / Math.max(1, b.threshold));
  return (
    <section>
      <div className="adm-head"><div><span className="kicker big">Inventar</span><h1 className="m0">Stoc</h1></div></div>
      <div className="kpis">
        {[['Epuizate', out, out], ['Sub prag', low, low], ['Unități în stoc', num(products.reduce((a, p) => a + p.stock, 0)), 0]].map(([l, v, warn]) => (
          <div key={l} className="kpi"><span className="kicker muted-k">{l}</span><span className="kpi-v" style={{ color: warn ? 'var(--color-accent-700)' : undefined }}>{v}</span></div>
        ))}
      </div>
      <div className="bar-under"><label className="check"><input type="checkbox" checked={lowOnly} onChange={() => setLowOnly(v => !v)} />Doar produse sub prag</label></div>
      <div className="tscroll"><div style={{ minWidth: 820 }}>
        <div className="tbl-head g-stock"><span>Produs</span><span>Categorie</span><span className="r">Stoc</span><span className="r">Prag</span><span>Status</span><span>Ajustare</span></div>
        {rows.map(p => {
          const o = p.stock === 0, l = !o && p.stock <= p.threshold;
          return (
            <div key={p.id} className="tbl-row g-stock">
              <span className="strong ell">{p.name}</span><span>{catLabel(p.cat)}</span>
              <span className="r stock-n" style={{ color: o || l ? 'var(--color-accent-700)' : undefined }}>{p.stock}</span>
              <span className="r muted">{p.threshold}</span>
              <span><span className="tag" style={{ background: o ? 'var(--color-accent)' : l ? 'var(--color-accent-200)' : 'var(--color-neutral-200)', color: o ? 'var(--color-bg)' : l ? 'var(--color-accent-800)' : 'var(--color-neutral-800)' }}>{o ? 'Epuizat' : l ? 'Stoc scăzut' : 'OK'}</span></span>
              <div className="row gap1">
                <div className="qty sm-qty">
                  <button className="btn btn-icon" aria-label={'Scade stocul ' + p.name} onClick={() => adj(p, -1)}>−</button>
                  <button className="btn btn-icon" aria-label={'Crește stocul ' + p.name} onClick={() => adj(p, 1)}>+</button>
                </div>
                <button className="btn btn-secondary sm" onClick={() => adj(p, 10)}>Recepție +10</button>
              </div>
            </div>
          );
        })}
      </div></div>
    </section>
  );
}

export default function Admin() {
  const { user, isAdmin, authReady, flash } = useShop();
  const [page, setPage] = useState('dash');
  const [products, setProducts] = useState(null);
  const [orders, setOrders] = useState(null);
  const [editing, setEditing] = useState(undefined);

  const load = useCallback(async () => {
    const [p, o] = await Promise.all([
      supabase.from('es_products').select(PRODUCT_COLS + ',image_source').order('id'),
      supabase.from('es_orders').select('*, es_order_items(*)').order('created_at', { ascending: false })
    ]);
    setProducts(p.data || []); setOrders(o.data || []);
  }, []);
  useEffect(() => { if (isAdmin) load(); }, [isAdmin, load]);

  const nav = useMemo(() => {
    if (!products || !orders) return [];
    const alerts = products.filter(p => p.stock <= p.threshold).length;
    const nw = orders.filter(o => o.status === 'Nouă').length;
    return [['dash', 'Dashboard', ''], ['products', 'Produse', products.length], ['orders', 'Comenzi', nw ? nw + ' noi' : ''], ['stock', 'Stoc', alerts ? alerts + ' alerte' : '']];
  }, [products, orders]);

  if (!authReady) return <p className="muted pad6">Se încarcă…</p>;
  if (!user || !isAdmin) return (
    <div className="pad6 narrow-page">
      <h1>Panou de administrare</h1>
      <p>{user ? 'Contul tău nu are acces de administrator.' : 'Intră în cont cu un cont de administrator.'}</p>
      <Link className="btn btn-primary" href="/cont">{user ? 'Contul meu' : 'Intră în cont'}</Link>
    </div>
  );

  const go = p => { setPage(p); setEditing(undefined); window.scrollTo(0, 0); };
  return (
    <div className="adm">
      <aside className="adm-side">
        <div className="adm-brand"><div className="logo">electroshoc<span>.ro</span></div><span className="kicker muted-k">Panou de administrare</span></div>
        <nav className="col">
          {nav.map(([id, label, badge]) => {
            const on = page === id;
            return (
              <button key={id} className="adm-nav" onClick={() => go(id)} aria-current={on ? 'page' : undefined}
                style={{ background: on ? 'var(--color-accent)' : 'transparent', color: on ? 'var(--color-bg)' : 'var(--color-text)' }}>
                <span>{label}</span><span className="xsmall normal">{badge}</span>
              </button>
            );
          })}
        </nav>
        <div className="adm-foot col gap2">
          <Link href="/">← Vezi magazinul</Link>
          <button className="linkish" onClick={() => supabase.auth.signOut()}>Ieși din cont</button>
        </div>
      </aside>
      <main className="adm-main">
        <Toast top={20} />
        {(!products || !orders) && <p className="muted">Se încarcă datele…</p>}
        {products && orders && (
          editing !== undefined ? <Edit product={editing} flash={flash} onDone={ch => { setEditing(undefined); if (ch) load(); }} />
          : page === 'dash' ? <Dashboard products={products} orders={orders} />
          : page === 'products' ? <Products products={products} onEdit={p => { setEditing(p); window.scrollTo(0, 0); }} onNew={() => setEditing(null)} />
          : page === 'orders' ? <Orders orders={orders} reload={load} flash={flash} />
          : <Stock products={products} reload={load} flash={flash} />
        )}
      </main>
    </div>
  );
}

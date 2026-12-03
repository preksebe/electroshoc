'use client';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useShop } from '@/components/ShopProvider';
import { useCartLines } from '@/components/useCartLines';
import { fmt, shipping, FREE_SHIP_FROM, SHIP_PRICE } from '@/lib/catalog';

const F = ({ id, label, type = 'text', v, set, full, auto }) => (
  <div className="field" style={full ? { gridColumn: '1/-1' } : undefined}>
    <label htmlFor={id}>{label}</label>
    <input id={id} className="input" type={type} value={v} autoComplete={auto} onChange={e => set(e.target.value)} />
  </div>
);

export default function Checkout() {
  const router = useRouter();
  const { cart, setCart, user } = useShop();
  const { lines, subtotal, ready } = useCartLines();
  const [f, setF] = useState({ name: '', phone: '', email: '', address: '', city: '', county: '', zip: '' });
  const [delivery, setDelivery] = useState('adresa');
  const [payment, setPayment] = useState('ramburs');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => { if (user?.email) setF(s => (s.email ? s : { ...s, email: user.email })); }, [user]);
  const set = k => v => setF(s => ({ ...s, [k]: v }));
  const ship = shipping(subtotal, delivery);

  const place = async () => {
    setErr(''); setBusy(true);
    const { data, error } = await supabase.rpc('es_place_order', {
      p: { ...f, delivery, payment, items: cart.map(l => ({ id: l.id, qty: l.qty, w: l.w })) }
    });
    setBusy(false);
    if (error) { setErr(error.message || 'Comanda nu a putut fi plasată.'); return; }
    try { sessionStorage.setItem('es-last-order', JSON.stringify(data)); } catch {}
    setCart([]);
    router.push('/comanda/' + data.no);
  };

  const opt = (name, cur, setCur, id, label, note) => (
    <label key={id} className="radio opt" style={{ background: cur === id ? 'var(--color-accent-100)' : 'transparent' }}>
      <input type="radio" name={name} checked={cur === id} onChange={() => setCur(id)} /><span className="dot mt3" />
      <span className="col gap-xxs"><span className="strong">{label}</span><span className="muted small">{note}</span></span>
    </label>
  );

  return (
    <section className="pt6">
      <h1>Finalizează comanda</h1>
      <div className="two-col">
        <div className="col-left pr6">
          <div className="step">
            <span className="step-no">01</span>
            <div className="col gap3">
              <h4 className="m0">Date de contact</h4>
              <div className="form-grid">
                <F id="name" label="Nume și prenume" v={f.name} set={set('name')} auto="name" />
                <F id="phone" label="Telefon" type="tel" v={f.phone} set={set('phone')} auto="tel" />
                <F id="email" label="Email" type="email" v={f.email} set={set('email')} auto="email" />
              </div>
            </div>
          </div>
          <div className="step">
            <span className="step-no">02</span>
            <div className="col gap3">
              <h4 className="m0">Livrare</h4>
              <div className="opts" role="radiogroup" aria-label="Livrare">
                {opt('delivery', delivery, setDelivery, 'adresa', 'Livrare la adresă', subtotal >= FREE_SHIP_FROM ? 'Gratuit' : SHIP_PRICE + ' lei · gratuit peste ' + FREE_SHIP_FROM + ' lei')}
                {opt('delivery', delivery, setDelivery, 'ridicare', 'Ridicare personală', 'Gratuit · te anunțăm când e gata')}
              </div>
              {delivery === 'adresa' && (
                <div className="form-grid">
                  <F id="address" label="Adresă" v={f.address} set={set('address')} full auto="street-address" />
                  <F id="city" label="Oraș" v={f.city} set={set('city')} auto="address-level2" />
                  <F id="county" label="Județ" v={f.county} set={set('county')} auto="address-level1" />
                  <F id="zip" label="Cod poștal" v={f.zip} set={set('zip')} auto="postal-code" />
                </div>
              )}
            </div>
          </div>
          <div className="step last">
            <span className="step-no">03</span>
            <div className="col gap3">
              <h4 className="m0">Plată</h4>
              <div className="opts" role="radiogroup" aria-label="Plată">
                {opt('payment', payment, setPayment, 'ramburs', 'Ramburs', delivery === 'ridicare' ? 'Plătești la ridicare' : 'Plătești curierului la livrare')}
                {opt('payment', payment, setPayment, 'transfer', 'Transfer bancar', 'Te contactăm cu datele de plată după comandă')}
              </div>
            </div>
          </div>
        </div>
        <aside className="summary pt6">
          <h4>Comanda ta</h4>
          {ready && !lines.length && <span className="muted">Coșul este gol. <Link href="/produse">Vezi produsele</Link></span>}
          {lines.map(l => (
            <div key={l.i} className="sum-line"><span>{l.qty} × {l.p.name}</span><span className="strong nowrap">{fmt(l.line)}</span></div>
          ))}
          <div className="sum-row"><span>Subtotal</span><span>{fmt(subtotal)}</span></div>
          <div className="sum-row"><span>Livrare</span><span>{ship ? fmt(ship) : 'Gratuit'}</span></div>
          <div className="rule my2" />
          <div className="sum-total"><span>Total</span><span>{fmt(subtotal + ship)}</span></div>
          {err && <div className="err" role="alert">{err}</div>}
          <button className="btn btn-primary btn-block between" onClick={place} disabled={!lines.length || busy}>
            {busy ? 'Se plasează…' : 'Plasează comanda'} <span>→</span>
          </button>
          <Link className="btn btn-secondary" href="/cos">Înapoi la coș</Link>
        </aside>
      </div>
    </section>
  );
}

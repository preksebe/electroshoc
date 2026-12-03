'use client';
import Link from 'next/link';
import ProductImage from '@/components/ProductImage';
import { useCartLines } from '@/components/useCartLines';
import { W_LABELS, fmt, shipping, wPrice, FREE_SHIP_FROM } from '@/lib/catalog';

export default function Cart() {
  const { lines, subtotal, update, remove, ready } = useCartLines();
  const ship = shipping(subtotal, 'adresa');
  return (
    <section className="pt6">
      <h1>Coșul tău</h1>
      {!ready && <p className="muted">Se încarcă…</p>}
      {ready && !lines.length && (
        <div className="empty col">
          <span>Coșul este gol.</span>
          <Link className="btn btn-primary" href="/produse">Vezi produsele</Link>
        </div>
      )}
      {ready && !!lines.length && (
        <div className="two-col">
          <div className="col-left">
            {lines.map(l => (
              <div key={l.i} className="cart-line">
                <div className="thumb"><ProductImage p={l.p} className="contain" /></div>
                <div className="col min0 gap-xs">
                  <span className="kicker">{l.p.brand}</span>
                  <Link href={'/produs/' + l.p.id} className="strong plink">{l.p.name}</Link>
                  <span className="muted small">{fmt(l.p.price)} / buc · {l.w ? W_LABELS[l.w] + ' (' + fmt(wPrice(l.p.price, l.w)) + ')' : 'Garanție standard'}</span>
                  <button className="btn btn-ghost small self-start pl0" onClick={() => remove(l.i)}>Elimină</button>
                </div>
                <div className="qty">
                  <button className="btn btn-icon" aria-label="Scade cantitatea" onClick={() => update(l.i, -1)}>−</button>
                  <span>{l.qty}</span>
                  <button className="btn btn-icon" aria-label="Crește cantitatea" onClick={() => update(l.i, 1)}>+</button>
                </div>
                <span className="line-total">{fmt(l.line)}</span>
              </div>
            ))}
          </div>
          <aside className="summary">
            <h4>Sumar</h4>
            <div className="sum-row"><span>Subtotal</span><span>{fmt(subtotal)}</span></div>
            <div className="sum-row"><span>Livrare la adresă</span><span>{ship ? fmt(ship) : 'Gratuit'}</span></div>
            <div className="rule my2" />
            <div className="sum-total"><span>Total</span><span>{fmt(subtotal + ship)}</span></div>
            <span className="muted xsmall">Livrare gratuită pentru comenzi peste {FREE_SHIP_FROM} lei sau la ridicare personală.</span>
            <Link className="btn btn-primary btn-block between" href="/checkout">Continuă spre checkout <span>→</span></Link>
            <Link className="btn btn-secondary" href="/produse">Continuă cumpărăturile</Link>
          </aside>
        </div>
      )}
    </section>
  );
}

'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { fmt } from '@/lib/catalog';

export default function Done() {
  const { no } = useParams();
  const [o, setO] = useState(null);
  useEffect(() => {
    try { const d = JSON.parse(sessionStorage.getItem('es-last-order')); if (d?.no === no) setO(d); } catch {}
  }, [no]);
  const note = !o ? '' : o.payment === 'transfer'
    ? 'Te contactăm cu datele pentru transferul bancar. Comanda se procesează după confirmarea plății; folosește ' + o.no + ' ca referință.'
    : o.delivery === 'ridicare' ? 'Te contactăm când comanda este pregătită pentru ridicare.' : 'Te contactăm când comanda pleacă spre tine.';
  return (
    <section className="done">
      <span className="kicker big">Comanda {no}</span>
      <h1 className="done-h">Mulțumim! Comanda a fost plasată.</h1>
      {o && (
        <div className="done-box">
          <div className="sum-row"><span>Total</span><span className="strong">{fmt(o.total)}</span></div>
          <div className="sum-row"><span>Livrare</span><span>{o.delivery === 'adresa' ? 'Livrare la adresă' : 'Ridicare personală'}</span></div>
          <div className="sum-row"><span>Plată</span><span>{o.payment === 'ramburs' ? 'Ramburs' : 'Transfer bancar'}</span></div>
        </div>
      )}
      {note && <p className="m0 pretty">{note}</p>}
      <Link className="btn btn-primary" href="/">Înapoi la magazin</Link>
    </section>
  );
}

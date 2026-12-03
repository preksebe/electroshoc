'use client';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { fmt } from '@/lib/catalog';

export default function Done() {
  const { no } = useParams();
  const [o, setO] = useState(null);
  const [mail, setMail] = useState('');
  useEffect(() => {
    let d = null;
    try { d = JSON.parse(sessionStorage.getItem('es-last-order')); } catch {}
    if (d?.no !== no) return;
    setO(d);
    if (d.token) {
      setMail('Trimitem factura pe email…');
      fetch('/api/comanda/email', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ no: d.no, token: d.token }) })
        .then(r => r.json())
        .then(r => setMail(r.sent ? 'Factura a fost trimisă și pe email.' : 'Factura nu a putut fi trimisă pe email (' + (r.reason || 'eroare') + '). O poți descărca de aici.'))
        .catch(() => setMail('Factura nu a putut fi trimisă pe email. O poți descărca de aici.'));
    }
  }, [no]);
  const note = !o ? '' : o.payment === 'transfer'
    ? 'Te contactăm cu datele pentru transferul bancar. Comanda se procesează după confirmarea plății; folosește ' + o.no + ' ca referință.'
    : o.delivery === 'ridicare' ? 'Te contactăm când comanda este pregătită pentru ridicare.' : 'Te contactăm când comanda pleacă spre tine.';
  const invoiceUrl = o?.token ? '/api/factura/' + encodeURIComponent(o.no) + '?k=' + o.token : '';
  return (
    <section className="done">
      <span className="kicker big">Comanda {no}</span>
      <h1 className="done-h">Mulțumim! Comanda a fost plasată.</h1>
      {o && (
        <div className="done-box">
          <div className="sum-row"><span>Total</span><span className="strong">{fmt(o.total)}</span></div>
          <div className="sum-row"><span>Livrare</span><span>{o.delivery === 'adresa' ? 'Livrare la adresă' : 'Ridicare personală'}</span></div>
          <div className="sum-row"><span>Plată</span><span>{o.payment === 'ramburs' ? 'Ramburs' : 'Transfer bancar'}</span></div>
          {o.invoice_no && <div className="sum-row"><span>Factură</span><span className="strong">{o.invoice_no}</span></div>}
          {o.awb && <div className="sum-row"><span>AWB</span><span className="strong">{o.awb}</span></div>}
        </div>
      )}
      {o?.invoice_no && (
        <div className="err">Factura și AWB-ul sunt de test, fără valoare fiscală și fără curier real.</div>
      )}
      {note && <p className="m0 pretty">{note}</p>}
      {mail && <p className="m0 muted small" role="status">{mail}</p>}
      <div className="row gap2 wrap-row">
        {invoiceUrl && <a className="btn btn-primary" href={invoiceUrl} target="_blank" rel="noopener">Descarcă factura (PDF)</a>}
        <Link className="btn btn-secondary" href="/">Înapoi la magazin</Link>
      </div>
    </section>
  );
}

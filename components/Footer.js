import Link from 'next/link';
import { CATS } from '@/lib/catalog';

export default function Footer() {
  return (
    <footer className="ftr">
      <div className="wrap ftr-in">
        <span className="logo small-logo">electroshoc<span>.ro</span></span>
        <div className="fcol">
          <h6>Categorii</h6>
          {CATS.map(c => <Link key={c.id} href={'/produse?cat=' + c.id}>{c.label}</Link>)}
        </div>
        <div className="fcol">
          <h6>Plată și livrare</h6>
          <span>Ramburs</span><span>Transfer bancar</span><span>Ridicare personală</span>
        </div>
        <div className="fcol">
          <h6>Cont</h6>
          <Link href="/cont">Intră în cont</Link>
          <Link href="/admin">Panou de admin →</Link>
        </div>
      </div>
    </footer>
  );
}

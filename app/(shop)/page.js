'use client';
import Link from 'next/link';
import ProductCard from '@/components/ProductCard';
import ProductImage from '@/components/ProductImage';
import { useProducts } from '@/components/useProducts';
import { CATS, fmt } from '@/lib/catalog';

export default function Home() {
  const { products, error } = useProducts();
  const P = products || [];
  const heroP = P.find(p => p.cat === 'tv' && p.image_url);
  // „Cele mai vândute” vine din comenzile reale; până la primele comenzi arătăm produsele cele mai văzute.
  const featured = P.slice().sort((a, b) => b.views - a.views || a.id - b.id).slice(0, 4);
  return (
    <>
      <section className="hero">
        <div className="hero-txt">
          <span className="kicker big">Televizoare · Monitoare · Periferice</span>
          <h1 className="hero-h">Electronice alese cu grijă, la preț corect.</h1>
          <div className="row gap2 wrap-row">
            <Link className="btn btn-primary wide-btn" href="/produse">Vezi toate produsele <span>→</span></Link>
            <Link className="btn btn-secondary pad-btn" href="/produse?cat=deals">Reduceri</Link>
          </div>
        </div>
        <div className="hero-img grayscale">{heroP && <ProductImage p={heroP} className="cover" />}</div>
      </section>

      <section className="cats">
        {CATS.map((c, i) => {
          const ps = P.filter(p => p.cat === c.id);
          return (
            <Link key={c.id} href={'/produse?cat=' + c.id} className="cat-cell">
              <span className="muted small">0{i + 1}</span>
              <div>
                <h2 className="cat-h">{c.label}</h2>
                <span className="muted small">{ps.length} produse{ps.length ? ' · de la ' + fmt(Math.min(...ps.map(p => p.price))) : ''}</span>
              </div>
            </Link>
          );
        })}
      </section>

      <section className="pt8">
        <div className="row between baseline mb4">
          <h2 className="m0">Recomandate</h2>
          <Link className="btn btn-ghost" href="/produse">Toate produsele →</Link>
        </div>
        {error && <p>{error}</p>}
        {!products && <p className="muted">Se încarcă produsele…</p>}
        <div className="grid-cards">{featured.map(p => <ProductCard key={p.id} p={p} />)}</div>
      </section>

      <section className="banner">
        <h2 className="banner-h">Plătești la livrare sau prin transfer. Ori ridici comanda personal.</h2>
        <div className="banner-r">
          <span>Garanție extinsă disponibilă pentru televizoare, monitoare și periferice.</span>
          <Link className="btn banner-btn" href="/produse">Începe cumpărăturile <span>→</span></Link>
        </div>
      </section>
    </>
  );
}

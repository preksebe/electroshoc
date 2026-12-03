'use client';
import Link from 'next/link';
import { useShop } from './ShopProvider';
import { catLabel, discount, fmt, stockLabel } from '@/lib/catalog';
import ProductImage from './ProductImage';
import FavButton from './FavButton';

export default function ProductCard({ p }) {
  const { addToCart, toggleCompare, compare } = useShop();
  const inCmp = compare.includes(p.id);
  const href = '/produs/' + p.id;
  return (
    <div className="pcard">
      <FavButton p={p} className="pcard-fav" />
      <Link href={href} className="pcard-img" aria-label={p.name}>
        <ProductImage p={p} />
        <span className="pcard-cat">{catLabel(p.cat)}</span>
        {discount(p) && <span className="tag pcard-tag">{discount(p)}</span>}
      </Link>
      <div className="pcard-body">
        <span className="kicker">{p.brand}</span>
        <Link href={href} className="pcard-name">{p.name}</Link>
        <span className="muted small">{stockLabel(p.stock)}</span>
        <div className="pcard-price">
          <span className="price">{fmt(p.price)}</span>
          {discount(p) && <span className="old">{fmt(p.old_price)}</span>}
        </div>
      </div>
      <div className="pcard-actions">
        <button className="btn btn-primary" onClick={() => addToCart(p, 1, 0)} disabled={p.stock === 0}>Adaugă în coș</button>
        <button className="btn" onClick={() => toggleCompare(p.id)} style={{ color: inCmp ? 'var(--color-accent)' : 'var(--color-text)' }}>
          {inCmp ? '✓ Comparare' : '+ Compară'}
        </button>
      </div>
    </div>
  );
}

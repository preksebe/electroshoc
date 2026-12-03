'use client';
import { useShop } from './ShopProvider';

// Butonul de favorite: inimă goală / plină.
export default function FavButton({ p, className = '' }) {
  const { favs, toggleFav } = useShop();
  const on = favs.includes(p.id);
  return (
    <button type="button" className={'fav ' + (on ? 'on ' : '') + className} aria-pressed={on}
      aria-label={on ? 'Scoate ' + p.name + ' de la favorite' : 'Adaugă ' + p.name + ' la favorite'}
      title={on ? 'Scoate de la favorite' : 'Adaugă la favorite'}
      onClick={e => { e.preventDefault(); e.stopPropagation(); toggleFav(p); }}>
      <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
        <path d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.6 1.2 4.3 2.6h2c.7-1.4 2.2-2.6 4.3-2.6 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"
          fill={on ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
      </svg>
    </button>
  );
}

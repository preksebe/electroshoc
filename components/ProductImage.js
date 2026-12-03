'use client';
import { useState } from 'react';

// Poza produsului; dacă lipsește sau nu se încarcă, rămâne fundalul gri din design.
export default function ProductImage({ p, className = 'pimg' }) {
  const [bad, setBad] = useState(false);
  if (!p?.image_url || bad) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img className={className} src={p.image_url} alt={p.name} loading="lazy" referrerPolicy="no-referrer" onError={() => setBad(true)} />
  );
}

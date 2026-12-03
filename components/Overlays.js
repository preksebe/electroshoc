'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useShop } from './ShopProvider';
import { supabase } from '@/lib/supabase';

export function Toast({ top = 20 }) {
  const { toast } = useShop();
  if (!toast) return null;
  return <div className="toast" role="status" style={{ top }}>{toast}</div>;
}

export function CompareTray() {
  const { compare, setCompare } = useShop();
  const path = usePathname();
  const [names, setNames] = useState('');
  useEffect(() => {
    if (!compare.length) { setNames(''); return; }
    supabase.from('es_products').select('id,name').in('id', compare).then(({ data }) => {
      setNames(compare.map(id => (data || []).find(p => p.id === id)?.name).filter(Boolean).join('  ·  '));
    });
  }, [compare]);
  if (!compare.length || path === '/comparare') return null;
  return (
    <div className="tray">
      <div className="wrap tray-in">
        <strong>Comparare {compare.length}/3</strong>
        <span className="tray-names">{names}</span>
        <Link className="btn btn-primary" href="/comparare">Compară</Link>
        <button className="btn" onClick={() => setCompare([])} style={{ color: 'var(--color-bg)' }}>Golește</button>
      </div>
    </div>
  );
}

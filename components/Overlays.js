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

// Bara de sus care anunță reducerile la produsele favorite (pe tot site-ul).
export function SaleBar() {
  const { user, unread, refreshNotes } = useShop();
  const path = usePathname();
  const [n, setN] = useState(null);
  useEffect(() => {
    if (!user || !unread) { setN(null); return; }
    supabase.from('es_notifications').select('id,product_id,product_name,old_price,new_price').is('read_at', null)
      .order('created_at', { ascending: false }).limit(1).then(({ data }) => setN(data?.[0] || null));
  }, [user, unread]);
  if (!n || path === '/cont') return null;
  const seen = async () => {
    await supabase.from('es_notifications').update({ read_at: new Date().toISOString() }).eq('id', n.id);
    refreshNotes();
  };
  const fmtLei = v => String(v).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' lei';
  return (
    <div className="salebar" role="status">
      <div className="wrap salebar-in">
        <span><strong>Reducere la un produs favorit:</strong> {n.product_name} costă acum {fmtLei(n.new_price)} <s>{fmtLei(n.old_price)}</s>{unread > 1 ? ' · încă ' + (unread - 1) + ' notificări' : ''}</span>
        <span className="row gap2">
          {n.product_id && <Link className="btn salebar-btn" href={'/produs/' + n.product_id} onClick={seen}>Vezi produsul</Link>}
          <button className="btn salebar-x" onClick={seen}>Am văzut</button>
        </span>
      </div>
    </div>
  );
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

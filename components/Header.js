'use client';
import Link from 'next/link';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useState } from 'react';
import { useShop } from './ShopProvider';
import { CATS } from '@/lib/catalog';

function Nav() {
  const sp = useSearchParams();
  const path = usePathname();
  const cur = path === '/produse' ? sp.get('cat') || 'all' : '';
  const items = [...CATS, { id: 'deals', label: 'Reduceri' }];
  return (
    <nav className="hnav" aria-label="Categorii">
      {items.map(c => (
        <Link key={c.id} href={'/produse?cat=' + c.id}
          style={{ color: cur === c.id ? 'var(--color-accent)' : c.id === 'deals' ? 'var(--color-accent-700)' : 'var(--color-text)' }}>
          {c.label}
        </Link>
      ))}
    </nav>
  );
}

function Search() {
  const router = useRouter();
  const sp = useSearchParams();
  const [q, setQ] = useState(sp.get('q') || '');
  useEffect(() => { setQ(sp.get('q') || ''); }, [sp]);
  return (
    <form className="hsearch" role="search" onSubmit={e => { e.preventDefault(); router.push('/produse?q=' + encodeURIComponent(q.trim())); }}>
      <label htmlFor="q" className="sr-only">Caută produse</label>
      <input id="q" className="input" placeholder="Caută produse" value={q} onChange={e => setQ(e.target.value)} />
    </form>
  );
}

export default function Header() {
  const { cartCount, compare, user, isAdmin, unread, favs } = useShop();
  return (
    <header className="hdr">
      <div className="wrap hdr-in">
        <Link href="/" className="logo">electroshoc<span>.ro</span></Link>
        <Suspense fallback={<nav className="hnav" />}><Nav /></Suspense>
        <Suspense fallback={<div className="hsearch" />}><Search /></Suspense>
        <div className="hbtns">
          {isAdmin && <Link className="btn btn-ghost" href="/admin">Admin</Link>}
          <Link className="btn btn-ghost" href="/cont">
            {user ? 'Contul meu' : 'Intră în cont'}
            {unread > 0 && <span className="badge" aria-label={unread + ' notificări noi'}>{unread}</span>}
          </Link>
          {user && <Link className="btn btn-secondary" href="/cont#favorite" aria-label={'Favorite: ' + favs.length}>♥ {favs.length}</Link>}
          <Link className="btn btn-secondary" href="/comparare">Comparare {compare.length}</Link>
          <Link className="btn btn-primary" href="/cos">Coș · {cartCount}</Link>
        </div>
      </div>
    </header>
  );
}

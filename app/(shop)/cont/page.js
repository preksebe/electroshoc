'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useShop } from '@/components/ShopProvider';
import { fmt, PRODUCT_COLS } from '@/lib/catalog';
import ProductCard from '@/components/ProductCard';

function AuthForm() {
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [pass, setPass] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async e => {
    e.preventDefault();
    setErr(''); setMsg(''); setBusy(true);
    if (mode === 'login') {
      const { error } = await supabase.auth.signInWithPassword({ email, password: pass });
      if (error) setErr(error.message === 'Invalid login credentials' ? 'Email sau parolă greșită.' : error.message);
    } else if (mode === 'register') {
      if (pass.length < 8) { setErr('Parola trebuie să aibă cel puțin 8 caractere.'); setBusy(false); return; }
      const { data, error } = await supabase.auth.signUp({ email, password: pass, options: { emailRedirectTo: location.origin + '/cont' } });
      if (error) setErr(error.message);
      else if (!data.session) setMsg('Ți-am trimis un email de confirmare. Deschide linkul din el, apoi intră în cont.');
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: location.origin + '/cont?parola=noua' });
      if (error) setErr(error.message); else setMsg('Dacă adresa are cont, primești un email cu linkul de schimbare a parolei.');
    }
    setBusy(false);
  };

  return (
    <form className="auth" onSubmit={submit}>
      <div className="seg" role="radiogroup" aria-label="Alege">
        {[['login', 'Intră în cont'], ['register', 'Cont nou'], ['reset', 'Am uitat parola']].map(([id, l]) => (
          <label key={id} className="seg-opt"><input type="radio" name="mode" checked={mode === id} onChange={() => { setMode(id); setErr(''); setMsg(''); }} />{l}</label>
        ))}
      </div>
      <div className="field"><label htmlFor="em">Email</label><input id="em" className="input" type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} /></div>
      {mode !== 'reset' && (
        <div className="field"><label htmlFor="pw">Parolă</label><input id="pw" className="input" type="password" required autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={pass} onChange={e => setPass(e.target.value)} /></div>
      )}
      {err && <div className="err" role="alert">{err}</div>}
      {msg && <div className="ok" role="status">{msg}</div>}
      <button className="btn btn-primary between" disabled={busy}>
        {mode === 'login' ? 'Intră în cont' : mode === 'register' ? 'Creează contul' : 'Trimite linkul'} <span>→</span>
      </button>
    </form>
  );
}

function NewPassword() {
  const [pass, setPass] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const save = async e => {
    e.preventDefault(); setErr(''); setMsg('');
    if (pass.length < 8) { setErr('Parola trebuie să aibă cel puțin 8 caractere.'); return; }
    const { error } = await supabase.auth.updateUser({ password: pass });
    if (error) setErr(error.message); else { setMsg('Parola a fost schimbată.'); setPass(''); }
  };
  return (
    <form className="auth" onSubmit={save}>
      <h4 className="m0">Schimbă parola</h4>
      <div className="field"><label htmlFor="np">Parolă nouă</label><input id="np" className="input" type="password" autoComplete="new-password" value={pass} onChange={e => setPass(e.target.value)} /></div>
      {err && <div className="err" role="alert">{err}</div>}
      {msg && <div className="ok" role="status">{msg}</div>}
      <button className="btn btn-secondary">Salvează parola</button>
    </form>
  );
}

function Notes() {
  const { user, unread, refreshNotes } = useShop();
  const [notes, setNotes] = useState(null);
  const load = () => supabase.from('es_notifications').select('id,product_id,product_name,old_price,new_price,created_at,read_at')
    .order('created_at', { ascending: false }).limit(30).then(({ data }) => setNotes(data || []));
  useEffect(() => { if (user) load(); }, [user, unread]);
  const readAll = async () => {
    await supabase.from('es_notifications').update({ read_at: new Date().toISOString() }).is('read_at', null);
    refreshNotes(); load();
  };
  return (
    <div className="pt6" id="notificari">
      <div className="row between baseline gap3 wrap-row">
        <h3 className="m0">Notificări</h3>
        {unread > 0 && <button className="btn btn-ghost" onClick={readAll}>Marchează toate ca văzute</button>}
      </div>
      {notes === null ? <p className="muted">Se încarcă…</p> : !notes.length ? <p className="muted">Nicio notificare. Când scade prețul unui produs de la favorite, te anunțăm aici și pe email.</p> : (
        <div className="specs mt3">
          {notes.map(n => (
            <div key={n.id} className="spec-row three" style={{ fontWeight: n.read_at ? 400 : 600 }}>
              <span>{n.read_at ? '' : '● '}Reducere: {n.product_id ? <Link href={'/produs/' + n.product_id}>{n.product_name}</Link> : n.product_name}</span>
              <span>{fmt(n.new_price)} <s className="muted">{fmt(n.old_price)}</s></span>
              <span className="muted">{new Date(n.created_at).toLocaleDateString('ro-RO')}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function Favorites() {
  const { favs } = useShop();
  const [prods, setProds] = useState(null);
  const key = favs.slice().sort().join(',');
  useEffect(() => {
    if (!key) { setProds([]); return; }
    supabase.from('es_products').select(PRODUCT_COLS).in('id', key.split(',').map(Number)).then(({ data }) => setProds(data || []));
  }, [key]);
  return (
    <div className="pt6" id="favorite">
      <h3>Favorite</h3>
      {prods === null ? <p className="muted">Se încarcă…</p> : !prods.length
        ? <p className="muted">Nu ai produse la favorite. Apasă inima de pe un produs ca să-l salvezi aici.</p>
        : <div className="grid-cards">{prods.map(p => <ProductCard key={p.id} p={p} />)}</div>}
    </div>
  );
}

export default function Account() {
  const { user, isAdmin, authReady } = useShop();
  const [orders, setOrders] = useState(null);
  useEffect(() => {
    if (!user) { setOrders(null); return; }
    supabase.from('es_orders').select('no,created_at,total,status,view_token,invoice_no,awb').eq('user_id', user.id).order('created_at', { ascending: false })
      .then(({ data }) => setOrders(data || []));
  }, [user]);

  if (!authReady) return <p className="muted pt8">Se încarcă…</p>;
  if (!user) return (
    <section className="pt6 narrow-page">
      <h1>Contul tău</h1>
      <AuthForm />
    </section>
  );
  return (
    <section className="pt6 narrow-page">
      <h1>Contul tău</h1>
      <p className="muted">Ești conectat ca {user.email}.</p>
      <div className="row gap2 wrap-row mb4">
        {isAdmin && <Link className="btn btn-primary" href="/admin">Panou de admin →</Link>}
        <button className="btn btn-secondary" onClick={() => supabase.auth.signOut()}>Ieși din cont</button>
      </div>
      <h3>Comenzile mele</h3>
      {orders === null ? <p className="muted">Se încarcă…</p> : !orders.length ? <p className="muted">Nu ai comenzi încă.</p> : (
        <div className="specs">
          {orders.map(o => (
            <div key={o.no} className="spec-row three">
              <span className="strong">{o.no}</span>
              <span className="muted">{new Date(o.created_at).toLocaleDateString('ro-RO')}</span>
              <span className="col gap-xxs">
                <span>{fmt(o.total)} · {o.status}</span>
                {o.awb && <span className="muted xsmall">AWB {o.awb}</span>}
                {o.invoice_no && <a className="xsmall strong" href={'/api/factura/' + encodeURIComponent(o.no) + '?k=' + o.view_token} target="_blank" rel="noopener">Factura {o.invoice_no} (PDF)</a>}
              </span>
            </div>
          ))}
        </div>
      )}
      <Notes />
      <Favorites />
      <div className="pt6"><NewPassword /></div>
    </section>
  );
}

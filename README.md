# electroshoc.ro

Magazin online de televizoare, monitoare și periferice, construit după designul făcut în Claude Design.

- **Front-end:** Next.js (App Router), stilurile din sistemul de design Modernist (`ds.css`).
- **Date și conturi:** Supabase (tabelele `es_products`, `es_orders`, `es_order_items`, `es_admins`).
- **Găzduire:** Vercel.

## Pornire locală

```
npm install
npm run dev
```

Ai nevoie de un fișier `.env.local` cu:

```
NEXT_PUBLIC_SUPABASE_URL=...
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=...
```

Cheia „publishable” e publică prin natura ei; datele sunt protejate de regulile RLS din baza de date.
Comenzile se plasează prin funcția `es_place_order`, care recalculează prețurile și stocul în baza de date.

## Notă despre produse

Cele 30 de produse sunt date de pornire: prețurile și pozele sunt luate de pe eMAG (3 decembrie 2026), iar stocul de 10 bucăți e provizoriu. Se înlocuiesc din panoul de admin înainte de lansare.

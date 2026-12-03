// Date fixe ale magazinului: categorii, câmpuri de specificații, formatare.
export const CATS = [
  { id: 'tv', label: 'Televizoare' },
  { id: 'mon', label: 'Monitoare' },
  { id: 'per', label: 'Periferice' }
];

export const SPEC_KEYS = {
  tv: ['Diagonală', 'Rezoluție', 'Panou', 'Rată refresh', 'HDR', 'Sistem Smart'],
  mon: ['Diagonală', 'Rezoluție', 'Panou', 'Rată refresh', 'Timp răspuns', 'Conectori'],
  per: ['Tip', 'Conectare', 'Senzor / switch', 'Iluminare', 'Greutate']
};

export const W_LABELS = ['Fără garanție extinsă', '+1 an garanție', '+2 ani garanție'];

export const fmt = n => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' lei';
export const num = n => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const catLabel = id => (CATS.find(c => c.id === id) || {}).label || '';

// Aceeași regulă ca în baza de date (funcția es_place_order).
export const wPrice = (price, w) =>
  w === 1 ? Math.round((price * 0.08) / 10) * 10 : w === 2 ? Math.round((price * 0.14) / 10) * 10 : 0;

export const SHIP_PRICE = 25;
export const FREE_SHIP_FROM = 500;
export const shipping = (subtotal, delivery) =>
  delivery === 'ridicare' || subtotal >= FREE_SHIP_FROM || subtotal === 0 ? 0 : SHIP_PRICE;

export const stockLabel = s => (s === 0 ? 'Stoc epuizat' : s <= 3 ? 'Ultimele ' + s + ' bucăți' : 'În stoc');
export const discount = p => (p.old_price && p.old_price > p.price ? '−' + Math.round((1 - p.price / p.old_price) * 100) + '%' : '');

export const PRODUCT_COLS = 'id,cat,brand,name,model,price,old_price,stock,threshold,status,description,specs,image_url,views';

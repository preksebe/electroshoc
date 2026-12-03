import fs from 'node:fs';
import path from 'node:path';
import { PDFDocument, rgb } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { W_LABELS } from './catalog';

// Factura de TEST: document generat de site, fără valoare fiscală (magazinul nu are încă o firmă).
const FONT_DIR = path.join(process.cwd(), 'lib', 'fonts');
const EXT = /[ăĂșȘțȚşŞţŢ]/;
const lei = n => String(Math.round(n || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ' lei';
const INK = rgb(0x20 / 255, 0x1e / 255, 0x1d / 255);
const MUTED = rgb(0x60 / 255, 0x5d / 255, 0x5d / 255);
const ACCENT = rgb(0xec / 255, 0x30 / 255, 0x13 / 255);

export async function invoicePdf(o) {
  const pdf = await PDFDocument.create();
  pdf.registerFontkit(fontkit);
  // Fontul complet (cu ă, â, î, ș, ț); ligaturile oprite, ca „fi” să rămână două litere.
  const load = f => pdf.embedFont(fs.readFileSync(path.join(FONT_DIR, f)), { subset: true, features: { liga: false } });
  const reg = await load('Archivo_400Regular.ttf'), bold = await load('Archivo_800ExtraBold.ttf');
  const F = { r: reg, rx: reg, b: bold, bx: bold };
  pdf.setTitle('Factura ' + o.invoice_no);
  let page = pdf.addPage([595.28, 841.89]); // A4
  const M = 48, W = 595.28 - 2 * M;

  // Fonturile vin în două bucăți (latin + latin-ext), așa că scriem fiecare literă cu fontul care o are.
  const runs = (t, bold) => {
    const out = [];
    for (const ch of String(t ?? '')) {
      const f = EXT.test(ch) ? (bold ? F.bx : F.rx) : (bold ? F.b : F.r);
      if (out.length && out[out.length - 1].f === f) out[out.length - 1].s += ch; else out.push({ f, s: ch });
    }
    return out;
  };
  const width = (t, size, bold) => runs(t, bold).reduce((a, r) => a + r.f.widthOfTextAtSize(r.s, size), 0);
  const text = (t, x, y, { size = 10, bold = false, color = INK, align = 'left' } = {}) => {
    let cx = align === 'right' ? x - width(t, size, bold) : x;
    for (const r of runs(t, bold)) { page.drawText(r.s, { x: cx, y, size, font: r.f, color }); cx += r.f.widthOfTextAtSize(r.s, size); }
  };
  const fit = (t, max, size, bold) => { let s = String(t); while (s.length > 3 && width(s, size, bold) > max) s = s.slice(0, -2); return s === String(t) ? s : s.trimEnd() + '…'; };
  const rule = (y, thick = 1) => page.drawLine({ start: { x: M, y }, end: { x: M + W, y }, thickness: thick, color: INK, opacity: thick > 1 ? 1 : 0.4 });

  let y = 841.89 - M;
  text('electroshoc', M, y - 18, { size: 22, bold: true });
  text('.ro', M + width('electroshoc', 22, true), y - 18, { size: 22, bold: true, color: ACCENT });
  text('FACTURĂ', M + W, y - 18, { size: 22, bold: true, align: 'right' });
  y -= 40;
  page.drawRectangle({ x: M, y: y - 30, width: W, height: 30, color: rgb(1, 0.95, 0.94) });
  text('DOCUMENT DE TEST, FĂRĂ VALOARE FISCALĂ. Magazinul nu emite încă facturi reale.', M + 10, y - 19, { size: 9.5, bold: true, color: ACCENT });
  y -= 52;

  const date = d => new Date(d).toLocaleDateString('ro-RO', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Europe/Bucharest' });
  const col2 = M + W / 2 + 10;
  text('FURNIZOR', M, y, { size: 8, bold: true, color: MUTED });
  text('CLIENT', col2, y, { size: 8, bold: true, color: MUTED });
  y -= 15;
  const left = ['electroshoc.ro (magazin de test)', 'Date firmă: de completat'];
  const right = [o.name, o.phone, o.email, o.delivery === 'adresa' ? [o.address, o.city, o.county, o.zip].filter(Boolean).join(', ') : 'Ridicare personală'];
  for (let i = 0; i < Math.max(left.length, right.length); i++) {
    if (left[i]) text(fit(left[i], W / 2 - 20, 10, i === 0), M, y, { bold: i === 0 });
    if (right[i]) text(fit(right[i], W / 2 - 10, 10, i === 0), col2, y, { bold: i === 0 });
    y -= 14;
  }
  y -= 10;
  rule(y, 2); y -= 18;
  const meta = [['Nr. factură', o.invoice_no], ['Data', date(o.invoice_at || o.created_at)], ['Comanda', o.no], ['Plată', o.payment === 'ramburs' ? 'Ramburs' : 'Transfer bancar'], ['AWB', o.awb ? o.awb + ' (test)' : 'Ridicare personală']];
  const cw = W / meta.length;
  meta.forEach(([k, v], i) => { text(k.toUpperCase(), M + i * cw, y, { size: 7.5, bold: true, color: MUTED }); text(fit(v, cw - 4, 9, true), M + i * cw, y - 14, { size: 9, bold: true }); });
  y -= 30;
  rule(y, 2); y -= 20;

  const cx = { name: M, qty: M + W * 0.62, unit: M + W * 0.8, total: M + W };
  text('PRODUS', cx.name, y, { size: 7.5, bold: true, color: MUTED });
  text('CANT.', cx.qty, y, { size: 7.5, bold: true, color: MUTED, align: 'right' });
  text('PREȚ UNITAR', cx.unit, y, { size: 7.5, bold: true, color: MUTED, align: 'right' });
  text('VALOARE', cx.total, y, { size: 7.5, bold: true, color: MUTED, align: 'right' });
  y -= 8; rule(y); y -= 16;
  const line = (name, qty, unit) => {
    if (y < 140) { page = pdf.addPage([595.28, 841.89]); y = 841.89 - M; }
    text(fit(name, W * 0.55, 10), cx.name, y);
    text(String(qty), cx.qty, y, { align: 'right' });
    text(lei(unit), cx.unit, y, { align: 'right' });
    text(lei(unit * qty), cx.total, y, { align: 'right', bold: true });
    y -= 8; rule(y); y -= 16;
  };
  for (const i of o.items || []) {
    line(i.name, i.qty, i.unit_price);
    if (i.warranty) line('Garanție extinsă: ' + W_LABELS[i.warranty] + ' · ' + i.name, i.qty, i.warranty_price);
  }
  if (o.shipping) line('Livrare la adresă', 1, o.shipping);

  y -= 6;
  const sum = (k, v, big) => { text(k, M + W * 0.55, y, { size: big ? 13 : 10, bold: big }); text(v, M + W, y, { size: big ? 13 : 10, bold: true, align: 'right' }); y -= big ? 22 : 16; };
  sum('Subtotal', lei(o.subtotal));
  sum('Livrare', o.shipping ? lei(o.shipping) : 'Gratuit');
  page.drawLine({ start: { x: M + W * 0.55, y: y + 8 }, end: { x: M + W, y: y + 8 }, thickness: 2, color: INK });
  y -= 4;
  sum('Total de plată', lei(o.total), true);

  text('Prețurile sunt în lei. Document generat automat de electroshoc.ro pentru testare.', M, 60, { size: 8.5, color: MUTED });
  return pdf.save();
}

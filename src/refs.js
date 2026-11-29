// Referencias de celda (A1, B12, …) compartidas por la grilla y por importar/exportar.
export function colName(c) {
  let s = '';
  let n = c + 1;
  while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); }
  return s;
}
export function parseRef(text) {
  const m = /^\s*([A-Za-z]{1,3})\s*(\d{1,7})\s*$/.exec(text || '');
  if (!m) return null;
  let c = 0;
  for (const ch of m[1].toUpperCase()) c = c * 26 + (ch.charCodeAt(0) - 64);
  return { r: parseInt(m[2], 10) - 1, c: c - 1 };
}
export const ref = (r, c) => colName(c) + (r + 1);
// Rangos «A1:C3» (celdas combinadas, v0.0.25) ↔ { r1, c1, r2, c2 } (ordenado; una sola celda también vale)
export function parseRange(text) {
  const [a, b] = String(text || '').split(':');
  const p = parseRef(a); const q = b == null ? p : parseRef(b);
  if (!p || !q) return null;
  return { r1: Math.min(p.r, q.r), c1: Math.min(p.c, q.c), r2: Math.max(p.r, q.r), c2: Math.max(p.c, q.c) };
}
export const rangeName = (R) => (R.r1 === R.r2 && R.c1 === R.c2 ? ref(R.r1, R.c1) : `${ref(R.r1, R.c1)}:${ref(R.r2, R.c2)}`);
export const NUM_RE = /^[-+]?(\d+([.,]\d*)?|[.,]\d+)(e[-+]?\d+)?%?$/i;
export const isNum = (v) => v !== '' && v != null && NUM_RE.test(String(v).trim());

/* ---------- Números y fechas (desde transfer.js; v0.0.18 acá, así formulas.js y formato.js no dependen de transfer.js) ---------- */

// Texto → número (o null si debe quedar como texto). "3,5" y "3.5" son 3.5; "50%" es 0.5.
// Quedan como texto: ceros adelante ("00123"), con + adelante o más de 15 dígitos (teléfonos, CBU) y vacíos.
export function toNumber(text) {
  const t = String(text ?? '').trim();
  if (!NUM_RE.test(t)) return null;
  if (/^[-+]?0\d/.test(t) || t[0] === '+') return null;
  if ((t.split(/e/i)[0].match(/\d/g) || []).length > 15) return null;
  const pct = t.endsWith('%');
  let n = Number(t.replace('%', '').replace(',', '.'));
  if (!Number.isFinite(n)) return null;
  if (pct) n = Number((n / 100).toPrecision(15));
  return { n, pct };
}

const pad = (n) => String(n).padStart(2, '0');
const DATE_RE = /^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2})(?::(\d{2}))?)?$/;
const TIME_RE = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/;

// Texto "dd/mm/aaaa [hh:mm[:ss]]" o "hh:mm[:ss]" → fecha de Excel (en UTC, como la lee y escribe ExcelJS)
export function toDate(text) {
  const t = String(text ?? '').trim();
  let m = DATE_RE.exec(t);
  if (m) {
    const [d, mo, y, h = 0, mi = 0, s = 0] = m.slice(1).map((x) => (x == null ? 0 : +x));
    if (mo < 1 || mo > 12 || d < 1 || d > 31 || h > 23 || mi > 59 || s > 59) return null;
    const date = new Date(Date.UTC(y, mo - 1, d, h, mi, s));
    if (date.getUTCDate() !== d) return null; // 31/02 y similares
    return { date, nf: m[4] != null ? (m[6] != null ? 'dd/mm/yyyy hh:mm:ss' : 'dd/mm/yyyy hh:mm') : 'dd/mm/yyyy' };
  }
  m = TIME_RE.exec(t);
  if (m) {
    const [h, mi, s = 0] = m.slice(1).map((x) => (x == null ? 0 : +x));
    if (h > 23 || mi > 59 || s > 59) return null;
    return { date: new Date(Date.UTC(1899, 11, 30, h, mi, s)), nf: m[3] != null ? 'hh:mm:ss' : 'hh:mm' };
  }
  return null;
}

// Fecha de Excel ↔ número de serie (días desde el 30/12/1899, en UTC)
const EPOCH = Date.UTC(1899, 11, 30);
export const dateSerial = (date) => (date.getTime() - EPOCH) / 86400000;
export const serialDate = (n) => new Date(EPOCH + Math.round(n * 86400) * 1000);

// Rellenar (paso 4b-2, v0.0.23): qué va en las celdas nuevas al arrastrar el cuadradito de la esquina de la selección
// (o con «Rellenar hacia abajo / a la derecha»). Una «línea» es una columna (rellenando hacia abajo) o una fila (hacia
// la derecha). Como Excel y Google Sheets:
//   - varios números → sigue la serie (tendencia lineal: 1, 2 → 3, 4…; 10, 20, 30 → 40…). Un solo número se copia.
//   - fechas «dd/mm/aaaa» → de a un día (una sola), o con el paso de las que hay (también de a meses: 31/01, 28/02…).
//   - texto que termina en número («Item 1», «Semana 02») → sigue contando (el mismo texto adelante).
//   - lo demás (texto, mezcla, celdas vacías, porcentajes, horas) se repite en ciclo; las fórmulas se corren (shift).
import { toNumber, toDate } from './refs.js';

const pad = (n, w = 2) => String(n).padStart(w, '0');
const isF = (v) => typeof v === 'string' && v.length > 1 && v[0] === '=';

// Pendiente y ordenada de la recta que mejor pasa por los puntos (0, y0), (1, y1)… (como la tendencia de Excel)
function trend(ys) {
  const n = ys.length; let sx = 0; let sy = 0; let sxx = 0; let sxy = 0;
  ys.forEach((y, x) => { sx += x; sy += y; sxx += x * x; sxy += x * y; });
  const m = (n * sxy - sx * sy) / (n * sxx - sx * sx);
  return { m, b: (sy - m * sx) / n };
}
const clean = (n) => Number(n.toPrecision(15));
function numText(n, comma) { const t = String(clean(n)); return comma ? t.replace('.', ',') : t; }
function dateText(d) { return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`; }
// Sumar meses sin pasarse del último día del mes (31/01 + 1 mes = 28/02), desde el día del original
function addMonths(d, k) {
  const y = d.getUTCFullYear(); const m = d.getUTCMonth() + k; const day = d.getUTCDate();
  const last = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return new Date(Date.UTC(y, m, Math.min(day, last)));
}
const lastDay = (d) => d.getUTCDate() === new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();

// Tipo de serie de la línea de origen (o null = repetir en ciclo)
function kindOf(src) {
  if (!src.length || src.some((v) => v == null || v === '' || isF(v))) return null;
  const nums = src.map((v) => toNumber(v));
  if (nums.every((n) => n && !n.pct)) return src.length > 1 ? { t: 'n', ...trend(nums.map((n) => n.n)), comma: src.some((v) => v.includes(',')) } : null;
  const ds = src.map((v) => toDate(v));
  if (ds.every((d) => d && d.nf === 'dd/mm/yyyy')) {
    const dd = ds.map((d) => d.date);
    if (dd.length === 1) return { t: 'd', d0: dd[0], step: 1 };
    // De a meses: todas el mismo día (o todas el último del mes) y la misma cantidad de meses entre una y otra
    const mi = dd.map((d) => d.getUTCFullYear() * 12 + d.getUTCMonth());
    const dm = mi[1] - mi[0];
    const sameDay = dd.every((d) => d.getUTCDate() === dd[0].getUTCDate()) || dd.every(lastDay);
    if (dm !== 0 && sameDay && mi.every((m, i) => i === 0 || m - mi[i - 1] === dm)) return { t: 'm', d0: dd[0], step: dm, n0: dd.length, end: dd.every(lastDay) && !dd.every((d) => d.getUTCDate() === dd[0].getUTCDate()) };
    const days = dd.map((d) => d.getTime() / 86400000);
    const { m, b } = trend(days);
    return { t: 'dt', m, b };
  }
  if (ds.some((d) => d)) return null; // horas o fechas con hora: se repiten
  const tx = src.map((v) => /^([\s\S]*?)(\d{1,15})$/.exec(v));
  if (tx.every((x) => x && x[1] === tx[0][1] && x[1] !== '')) {
    const ns = tx.map((x) => +x[2]);
    const step = ns.length > 1 ? (ns[ns.length - 1] - ns[0]) / (ns.length - 1) : 1;
    return { t: 'x', pre: tx[0][1], last: ns[ns.length - 1], step: Number.isInteger(step) ? step : 1, w: tx[tx.length - 1][2].length, zero: tx.some((x) => x[2].length > 1 && x[2][0] === '0') };
  }
  return null;
}

// src: textos de la línea de origen (h); n: cuántas celdas nuevas; series: false = solo copiar en ciclo (Ctrl+D).
// shift(texto, d): la fórmula corrida d lugares a lo largo de la línea. Devuelve los n textos nuevos.
export function fillLine(src, n, { series = true, shift = (v) => v } = {}) {
  const h = src.length; const out = [];
  const k = series ? kindOf(src) : null;
  for (let i = 0; i < n; i++) {
    const t = h + i; // posición en la línea (0 = la primera de origen)
    if (!k) { const s = i % h; const v = src[s] ?? ''; out.push(isF(v) ? shift(v, t - s) : v); continue; }
    if (k.t === 'n') { out.push(numText(k.b + k.m * t, k.comma)); continue; }
    if (k.t === 'd') { out.push(dateText(new Date(k.d0.getTime() + (t * k.step) * 86400000))); continue; }
    if (k.t === 'm') {
      const d = addMonths(k.d0, t * k.step);
      out.push(dateText(k.end ? new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)) : d)); continue;
    }
    if (k.t === 'dt') { out.push(dateText(new Date(Math.round(k.b + k.m * t) * 86400000))); continue; }
    // texto + número
    const num = k.last + k.step * (i + 1);
    out.push(num < 0 ? src[i % h] : k.pre + (k.zero ? pad(num, k.w) : String(num)));
  }
  return out;
}

// Formatos de número, fecha y moneda para mostrar (Etapa 4a, v0.0.18): styles[k].nf con los códigos de Excel tal como
// se guardan en el .xlsx ("#,##0.00", "0%", "dd/mm/yyyy", "\"$ \"#,##0.00"), mostrados como en Excel en español de
// Argentina: coma decimal, punto de miles, meses y días en castellano. Lo que la celda tiene escrito no cambia (al
// editarla se ve el valor de siempre); solo cambia lo que se ve en la Grilla y el Reporte.
// Soporta secciones (positivo;negativo;cero;texto), texto entre comillas, \x, [$…] (moneda), [Red] (se ignora),
// porcentaje, miles, decimales fijos u opcionales (0 y #), notación E+ y fechas/horas (d, m, a/y, h, mm, s, [h], AM/PM).
import { toNumber, toDate, dateSerial, serialDate } from './refs.js';

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const MES3 = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const DIA3 = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
const p2 = (n) => String(n).padStart(2, '0');

// Número sin formato, como «General» de Excel en español: hasta 10 cifras, coma decimal y sin separador de miles
export function fmtGeneral(n) {
  if (!Number.isFinite(n)) return '#¡NUM!';
  if (n === 0) return '0';
  const a = Math.abs(n);
  let s = a >= 1e11 || a < 1e-9 ? '' : String(Number(n.toPrecision(10)));
  if (!s || /e/i.test(s)) {
    const [m, e] = n.toExponential(5).split('e');
    const ee = +e;
    return `${m.replace(/\.?0+$/, '').replace('.', ',')}E${ee < 0 ? '-' : '+'}${p2(Math.abs(ee))}`;
  }
  return s.replace('.', ',');
}

// Formatos de fábrica de Excel que dependen del idioma: en español se ven como fecha corta dd/mm/aaaa
const LOCAL = { 'mm-dd-yy': 'dd/mm/yyyy', 'm/d/yy': 'dd/mm/yyyy', 'm/d/yyyy': 'dd/mm/yyyy', 'm/d/yy h:mm': 'dd/mm/yyyy h:mm', 'm/d/yy hh:mm': 'dd/mm/yyyy hh:mm' };
export function normNf(nf) {
  if (!nf || typeof nf !== 'string') return null;
  const t = nf.trim();
  if (!t || /^general$/i.test(t)) return null;
  return LOCAL[t.toLowerCase()] || t;
}

function sections(f) {
  const out = []; let cur = ''; let q = false;
  for (let i = 0; i < f.length; i++) {
    const ch = f[i];
    if (ch === '"') { q = !q; cur += ch; continue; }
    if (!q && ch === '\\') { cur += ch + (f[i + 1] || ''); i++; continue; }
    if (!q && ch === ';') { out.push(cur); cur = ''; continue; }
    cur += ch;
  }
  out.push(cur);
  return out;
}
const bare = (sec) => sec.replace(/"[^"]*"/g, '').replace(/\\./g, '').replace(/\[(h+|m+|s+)\]/gi, 'h').replace(/\[[^\]]*\]/g, '').replace(/_.|\*./g, '');
const isDateSec = (sec) => { const b = bare(sec); return /[dmyhs]/i.test(b.replace(/AM\/PM|A\/P/gi, 'h')) && !/[0#?]/.test(b.replace(/s+\.0+/gi, 's')); };
export const isDateNf = (nf) => { const n = normNf(nf); return !!n && isDateSec(sections(n)[0]); };

// Partes de una sección: literales y los marcadores de número (0 # ? . , E+)
function parseSec(sec) {
  const items = []; let pat = ''; let pct = 0; let at = -1;
  const lit = (t) => { if (t) items.push(t); };
  for (let i = 0; i < sec.length; i++) {
    const ch = sec[i];
    if (ch === '"') { const j = sec.indexOf('"', i + 1); lit(sec.slice(i + 1, j < 0 ? sec.length : j)); i = j < 0 ? sec.length : j; continue; }
    if (ch === '\\') { lit(sec[i + 1] || ''); i++; continue; }
    if (ch === '_') { lit(' '); i++; continue; }
    if (ch === '*') { i++; continue; }
    if (ch === '[') {
      const j = sec.indexOf(']', i); const inner = sec.slice(i + 1, j < 0 ? sec.length : j);
      if (inner[0] === '$') lit(inner.slice(1).split('-')[0]);
      i = j < 0 ? sec.length : j; continue;
    }
    if (ch === '%') { pct++; lit('%'); continue; }
    if (ch === '@') continue;
    if ('0#?'.includes(ch) || ((ch === '.' || ch === ',') && (pat || /[0#?]/.test(sec[i + 1] || ''))) || (pat && /[eE]/.test(ch) && /[+-]/.test(sec[i + 1] || ''))) {
      if (at < 0) { at = items.length; items.push(null); }
      if (/[eE]/.test(ch)) { pat += `E${sec[i + 1]}`; i++; continue; }
      pat += ch; continue;
    }
    lit(ch);
  }
  return { items, pat, pct, at };
}
function fmtPattern(v, pat) {
  let exp = null;
  const em = /E([+-])(.*)$/.exec(pat);
  if (em) { exp = { sign: em[1], digits: (em[2].match(/0/g) || []).length || 1 }; pat = pat.slice(0, em.index); }
  const dot = pat.indexOf('.');
  let ip = dot < 0 ? pat : pat.slice(0, dot);
  const dp = dot < 0 ? '' : pat.slice(dot + 1).replace(/,/g, '');
  const sc = /,+$/.exec(ip.replace(/[^0#?,]/g, ''));
  if (sc && /[0#?]/.test(ip)) { v /= 1000 ** sc[0].length; ip = ip.replace(/,+$/, ''); }
  const thousands = /[0#?],+[0#?]/.test(ip);
  const minInt = (ip.match(/0/g) || []).length;
  const maxDec = (dp.match(/[0#?]/g) || []).length;
  const minDec = (/^0*/.exec(dp.replace(/[^0#?]/g, ''))[0]).length;
  let e = 0;
  if (exp && v !== 0) { e = Math.floor(Math.log10(v)); v /= 10 ** e; if (Number(v.toFixed(maxDec)) >= 10) { v /= 10; e++; } }
  const f = 10 ** maxDec;
  const rv = Math.round(Number((v * f).toPrecision(15))) / f;
  let [is, ds = ''] = rv.toFixed(maxDec).split('.');
  if (is === '0' && minInt === 0) is = '';
  is = is.padStart(minInt, '0');
  if (thousands) is = is.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  while (ds.length > minDec && ds.endsWith('0')) ds = ds.slice(0, -1);
  let s = is + (dot >= 0 ? `,${ds}` : '');
  if (exp) s += `E${e < 0 ? '-' : exp.sign === '+' ? '+' : ''}${String(Math.abs(e)).padStart(exp.digits, '0')}`;
  return { s, zero: rv === 0 };
}
function fmtNumSec(n, sec, minus) {
  const { items, pat, pct } = parseSec(sec);
  let v = Math.abs(n) * 100 ** pct;
  let numTxt = ''; let zero = v === 0;
  if (pat) { const r = fmtPattern(v, pat); numTxt = r.s; zero = r.zero; } else if (!items.length) numTxt = fmtGeneral(v);
  const body = items.map((x) => (x === null ? numTxt : x)).join('');
  return minus && n < 0 && !zero ? `-${body}` : body;
}
function fmtDateSec(serial, sec) {
  const toks = [];
  for (let i = 0; i < sec.length; i++) {
    const ch = sec[i];
    if (ch === '"') { const j = sec.indexOf('"', i + 1); toks.push({ lit: sec.slice(i + 1, j < 0 ? sec.length : j) }); i = j < 0 ? sec.length : j; continue; }
    if (ch === '\\') { toks.push({ lit: sec[i + 1] || '' }); i++; continue; }
    if (ch === '_') { toks.push({ lit: ' ' }); i++; continue; }
    if (ch === '*') { i++; continue; }
    if (ch === '[') {
      const j = sec.indexOf(']', i); const inner = sec.slice(i + 1, j < 0 ? sec.length : j);
      if (/^(h+|m+|s+)$/i.test(inner)) toks.push({ k: `[${inner[0].toLowerCase()}]`, n: inner.length });
      else if (inner[0] === '$') toks.push({ lit: inner.slice(1).split('-')[0] });
      i = j < 0 ? sec.length : j; continue;
    }
    if (/^(AM\/PM|A\/P)/i.test(sec.slice(i))) { const m = /^(AM\/PM|A\/P)/i.exec(sec.slice(i))[0]; toks.push({ k: 'ap', n: m.length }); i += m.length - 1; continue; }
    const l = ch.toLowerCase();
    if ('ymdhs'.includes(l)) {
      let j = i; while (j < sec.length && sec[j].toLowerCase() === l) j++;
      toks.push({ k: l, n: j - i }); i = j - 1; continue;
    }
    if (ch === '.' && toks.length && toks[toks.length - 1].k === 's' && sec[i + 1] === '0') {
      let j = i + 1; while (sec[j] === '0') j++;
      toks.push({ k: 'f', n: j - i - 1 }); i = j - 1; continue;
    }
    toks.push({ lit: ch });
  }
  const real = toks.filter((t) => t.k);
  real.forEach((t, i) => {
    if (t.k !== 'm') return;
    const prev = real[i - 1]; const next = real[i + 1];
    if ((prev && (prev.k === 'h' || prev.k === '[h]')) || (next && (next.k === 's' || next.k === '[s]'))) t.k = 'min';
  });
  const ampm = real.some((t) => t.k === 'ap');
  const d = serialDate(serial);
  const Y = d.getUTCFullYear(); const M = d.getUTCMonth(); const D = d.getUTCDate(); const W = d.getUTCDay();
  const h = d.getUTCHours(); const mi = d.getUTCMinutes(); const s = d.getUTCSeconds();
  const frac = serial - Math.floor(serial);
  return toks.map((t) => {
    if (!t.k) return t.lit;
    switch (t.k) {
      case 'y': return t.n <= 2 ? p2(Y % 100) : String(Y);
      case 'm': return t.n === 1 ? String(M + 1) : t.n === 2 ? p2(M + 1) : t.n === 3 ? MES3[M] : t.n === 5 ? MESES[M][0] : MESES[M];
      case 'd': return t.n === 1 ? String(D) : t.n === 2 ? p2(D) : t.n === 3 ? DIA3[W] : DIAS[W];
      case 'h': { const x = ampm ? (h % 12 || 12) : h; return t.n >= 2 ? p2(x) : String(x); }
      case 'min': return t.n >= 2 ? p2(mi) : String(mi);
      case 's': return t.n >= 2 ? p2(s) : String(s);
      case 'f': return (frac * 86400 % 1).toFixed(t.n).slice(2);
      case '[h]': return String(Math.floor(serial * 24));
      case '[m]': return String(Math.floor(serial * 1440));
      case '[s]': return String(Math.floor(serial * 86400));
      case 'ap': return t.n === 3 ? (h < 12 ? 'a' : 'p') : (h < 12 ? 'a. m.' : 'p. m.');
      default: return '';
    }
  }).join('');
}

// Número con un formato de Excel (fecha si el formato es de fecha: el número es el de serie)
export function formatNumber(n, nf) {
  const f = normNf(nf);
  if (!f || f === '@' || !Number.isFinite(n)) return fmtGeneral(n);
  try {
    const sec = sections(f);
    // Condiciones ([>100]…) no se evalúan: se usan como positivo / negativo / cero
    let i = 0;
    if (n < 0 && sec.length > 1 && sec[1] !== '') i = 1;
    else if (n === 0 && sec.length > 2 && sec[2] !== '') i = 2;
    const s = sec[i];
    if (/@/.test(bare(s)) && !/[0#?]/.test(bare(s))) return fmtGeneral(n); // sección de texto: el número sin formato
    if (isDateSec(s)) return n < 0 ? '#'.repeat(8) : fmtDateSec(n, s);
    return fmtNumSec(n, s, i === 0);
  } catch {
    return fmtGeneral(n);
  }
}
// Texto con un formato de sección de texto ("Código: "@): si no tiene, el texto tal cual
export function formatText(t, nf) {
  const f = normNf(nf);
  if (!f) return t;
  const sec = sections(f);
  const s = sec.length >= 4 ? sec[3] : sec.length === 1 && sec[0].includes('@') ? sec[0] : null;
  if (!s) return t;
  return s.replace(/"([^"]*)"|\\(.)|@/g, (m, q, e) => (q != null ? q : e != null ? e : t));
}
// Lo que se ve de una celda escrita a mano (no fórmula) con formato: número o fecha formateados; texto tal cual
export function formatRaw(raw, nf) {
  const f = normNf(nf);
  if (!f || raw === '' || raw == null) return raw;
  if (f === '@') return raw;
  const num = toNumber(raw);
  if (num) return formatNumber(num.n, f);
  if (isDateNf(f)) { const d = toDate(raw); if (d) return formatNumber(dateSerial(d.date), f); }
  return formatText(raw, f);
}
// Formato escrito en una fórmula TEXTO en castellano (coma decimal y punto de miles, «aaaa» para el año)
// → código de Excel (punto decimal y coma de miles, «yyyy»)
export function fromSpanishFmt(f) {
  let out = ''; let q = false;
  for (let i = 0; i < f.length; i++) {
    const ch = f[i];
    if (ch === '"') { q = !q; out += ch; continue; }
    if (q) { out += ch; continue; }
    if (ch === '\\') { out += ch + (f[i + 1] || ''); i++; continue; }
    if (ch === '[') { const j = f.indexOf(']', i); out += f.slice(i, j < 0 ? f.length : j + 1); i = j < 0 ? f.length : j; continue; }
    if (ch === ',') out += '.'; else if (ch === '.') out += ','; else out += ch;
  }
  return out.replace(/(?<![A-Za-z])a{4}(?![A-Za-z])/g, 'yyyy').replace(/(?<![A-Za-z])a{2}(?![A-Za-z])/g, 'yy');
}

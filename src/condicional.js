// Formato condicional (v0.2.3). Funciones puras (sin nada del navegador): se prueban en Node
// (pruebas/formulas/condicional.mjs). main.js arma las reglas, las dibuja y las guarda; transfer.js las pasa al .xlsx.
//
// Cada hoja guarda sus reglas en sheet.cf = [regla, …] (la primera tiene prioridad: si dos cambian lo mismo, gana la de
// más arriba; lo que no se pisa se suma, como en Excel). Viaja como un dato más de la hoja (Yjs «cf», Deshacer «m:cf»).
//   { id, r: 'A1:A20' (uno o más rangos separados por «,»; también «A:A» = toda la columna),
//     t: tipo (ver CF_TIPOS), v / v2: valores (texto como se escribe; «=…» = fórmula, relativa a la primera celda),
//     p: 1 = «los N %» en Mayores/Menores,
//     formato: bg (relleno), fc (color del texto), b, i, s (negrita, cursiva, tachado) — '#RRGGBB' o 1,
//     escalas: c1, c2 (y c3 en la de tres colores); barras: dc (color de la barra) }
import { parseRef, ref, colName, toNumber, toDate, dateSerial } from './refs.js';

export const CF_TIPOS = [
  // [tipo, texto, cuántos valores (0, 1, 2), grupo]
  ['gt', 'Mayor que', 1, 'Valor'], ['ge', 'Mayor o igual que', 1, 'Valor'], ['lt', 'Menor que', 1, 'Valor'], ['le', 'Menor o igual que', 1, 'Valor'],
  ['eq', 'Igual a', 1, 'Valor'], ['ne', 'Distinto de', 1, 'Valor'], ['bt', 'Entre', 2, 'Valor'], ['nb', 'No está entre', 2, 'Valor'],
  ['tx', 'El texto contiene', 1, 'Texto'], ['ntx', 'El texto no contiene', 1, 'Texto'], ['ts', 'Empieza con', 1, 'Texto'], ['te', 'Termina con', 1, 'Texto'],
  ['emp', 'Está vacía', 0, 'Texto'], ['nemp', 'No está vacía', 0, 'Texto'], ['err', 'Tiene un error', 0, 'Texto'],
  ['dup', 'Valores repetidos', 0, 'Rango'], ['uni', 'Valores únicos', 0, 'Rango'],
  ['top', 'Los mayores (N)', 1, 'Rango'], ['bot', 'Los menores (N)', 1, 'Rango'],
  ['avga', 'Por encima del promedio', 0, 'Rango'], ['avgb', 'Por debajo del promedio', 0, 'Rango'],
  ['fx', 'Fórmula (VERDADERO = con formato)', 1, 'Fórmula'],
  ['cs2', 'Escala de 2 colores', 0, 'Escalas y barras'], ['cs3', 'Escala de 3 colores', 0, 'Escalas y barras'], ['db', 'Barras de datos', 0, 'Escalas y barras'],
];
export const cfTipo = (t) => CF_TIPOS.find((x) => x[0] === t) || null;
export const CF_SCALE = (t) => t === 'cs2' || t === 'cs3' || t === 'db';
const HEX = /^#[0-9A-F]{6}$/i;
const MAX_CELLS = 200000; // tope de celdas por regla (una columna entera de una planilla grande entra)

// Formatos rápidos (como Excel)
export const CF_PRESETS = [
  { n: 'Relleno rojo claro con texto rojo oscuro', bg: '#FFC7CE', fc: '#9C0006' },
  { n: 'Relleno amarillo con texto amarillo oscuro', bg: '#FFEB9C', fc: '#9C5700' },
  { n: 'Relleno verde con texto verde oscuro', bg: '#C6EFCE', fc: '#006100' },
  { n: 'Relleno rojo claro', bg: '#FFC7CE' },
  { n: 'Texto rojo', fc: '#C00000' },
  { n: 'Negrita', b: 1 },
];

// Texto de rangos → [{ r1, c1, r2, c2 }] dentro de la hoja (rows × cols). «A:C» = columnas enteras; «3:5» = filas enteras.
export function cfRanges(text, rows, cols) {
  const out = [];
  for (const part of String(text || '').replace(/\$/g, '').toUpperCase().split(/[,;]/)) {
    const p = part.trim();
    if (!p) continue;
    let m = /^([A-Z]{1,3}):([A-Z]{1,3})$/.exec(p);
    if (m) {
      const a = parseRef(`${m[1]}1`); const b = parseRef(`${m[2]}1`);
      if (a && b) out.push({ r1: 0, r2: rows - 1, c1: Math.min(a.c, b.c), c2: Math.min(cols - 1, Math.max(a.c, b.c)) });
      continue;
    }
    m = /^(\d+):(\d+)$/.exec(p);
    if (m) {
      const a = +m[1] - 1; const b = +m[2] - 1;
      if (a >= 0 && b >= 0) out.push({ r1: Math.min(a, b), r2: Math.min(rows - 1, Math.max(a, b)), c1: 0, c2: cols - 1 });
      continue;
    }
    const [x, y] = p.split(':');
    const a = parseRef(x); const b = y == null ? a : parseRef(y);
    if (!a || !b) return null; // mal escrito
    out.push({ r1: Math.min(a.r, b.r), c1: Math.min(a.c, b.c), r2: Math.min(rows - 1, Math.max(a.r, b.r)), c2: Math.min(cols - 1, Math.max(a.c, b.c)) });
  }
  return out.filter((R) => R.r1 <= R.r2 && R.c1 <= R.c2);
}
// ¿Está bien escrito el rango? (para el diálogo)
export function cfRangeOk(text) {
  const s = String(text || '').trim();
  if (!s) return false;
  const R = cfRanges(s, 1e6, 16384);
  return !!R && R.length > 0;
}
// Rango de la regla en la forma de Excel (el .xlsx usa espacios entre rangos)
export const cfRangeXlsx = (text, rows, cols) => (cfRanges(text, rows, cols) || []).map((R) => (R.r1 === R.r2 && R.c1 === R.c2 ? ref(R.r1, R.c1) : `${ref(R.r1, R.c1)}:${ref(R.r2, R.c2)}`)).join(' ');

const fold = (s) => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// Número de un valor escrito (número, porcentaje o fecha dd/mm/aaaa), o null
export function cfNum(x) {
  if (typeof x === 'number') return Number.isFinite(x) ? x : null;
  if (typeof x === 'boolean' || x == null) return null;
  const s = String(x).trim();
  if (!s) return null;
  const n = toNumber(s);
  if (n) return n.n;
  const d = toDate(s);
  return d && d.date ? dateSerial(d.date) : null;
}
// Mezcla de dos colores '#RRGGBB' (k de 0 a 1)
function mix(a, b, k) {
  const pa = parseInt(a.slice(1), 16); const pb = parseInt(b.slice(1), 16);
  const ch = (s) => { const x = (pa >> s) & 255; const y = (pb >> s) & 255; return Math.round(x + (y - x) * k); };
  return `#${((1 << 24) + (ch(16) << 16) + (ch(8) << 8) + ch(0)).toString(16).slice(1).toUpperCase()}`;
}
// Lo que la regla cambia en una celda que cumple
function fmtOf(rule) {
  const o = {};
  if (HEX.test(rule.bg)) o.bg = rule.bg.toUpperCase();
  if (HEX.test(rule.fc)) o.fc = rule.fc.toUpperCase();
  if (rule.b) o.b = 1;
  if (rule.i) o.i = 1;
  if (rule.s) o.s = 1;
  return o;
}
export const cfHasFmt = (rule) => CF_SCALE(rule.t) || Object.keys(fmtOf(rule)).length > 0;

// Calcula el formato condicional de toda la hoja.
//   rules: sheet.cf; rows, cols: tamaño de la hoja
//   cell(r, c) → { v: valor (número, texto, booleano, error o null si vacía), t: texto que se ve (sin formato de número), err }
//   formula(text, r, c) → valor de la fórmula «text» pensada para la primera celda del rango, corrida a (r, c), o null
// Devuelve Map «A1» → { bg, fc, b, i, s, db: { p (0 a 100), c } }
export function cfCompute(rules, { rows, cols, cell, formula }) {
  const out = new Map();
  if (!Array.isArray(rules) || !rules.length) return out;
  // De la última a la primera: la de más arriba pisa
  for (let ri = rules.length - 1; ri >= 0; ri--) {
    const rule = rules[ri];
    if (!rule || !cfTipo(rule.t)) continue;
    const Rs = cfRanges(rule.r, rows, cols);
    if (!Rs || !Rs.length) continue;
    const cellsOf = [];
    let n = 0;
    for (const R of Rs) {
      for (let r = R.r1; r <= R.r2 && n < MAX_CELLS; r++) for (let c = R.c1; c <= R.c2 && n < MAX_CELLS; c++, n++) cellsOf.push([r, c, R]);
    }
    const first = Rs[0];
    const items = cellsOf.map(([r, c, R]) => { const x = cell(r, c) || {}; return { r, c, R, v: x.v, t: x.t == null ? '' : String(x.t), err: !!x.err, n: x.err ? null : cfNum(x.v) }; });
    const set = (it, f) => { const k = ref(it.r, it.c); out.set(k, { ...(out.get(k) || {}), ...f }); };
    const t = rule.t; const f = fmtOf(rule);
    // Valor de la regla: fijo o fórmula («=…», relativa a la primera celda del rango)
    const valAt = (raw, it) => {
      const s = String(raw == null ? '' : raw).trim();
      if (s.length > 1 && s[0] === '=' && formula) { const x = formula(s, it.r - first.r1, it.c - first.c1); return x; }
      return s;
    };
    if (t === 'cs2' || t === 'cs3' || t === 'db') {
      const nums = items.filter((it) => it.n != null && !(typeof it.v === 'string' && !it.t.trim()));
      if (!nums.length) continue;
      let lo = Infinity; let hi = -Infinity;
      for (const it of nums) { if (it.n < lo) lo = it.n; if (it.n > hi) hi = it.n; }
      if (t === 'db') {
        const base = Math.min(0, lo); const span = hi - base;
        const col = HEX.test(rule.dc) ? rule.dc.toUpperCase() : '#638EC6';
        for (const it of nums) {
          const p = span > 0 ? Math.max(0, Math.min(100, ((it.n - base) / span) * 100)) : (it.n > 0 ? 100 : 0);
          set(it, { db: { p: Math.round(p * 10) / 10, c: col } });
        }
        continue;
      }
      const c1 = HEX.test(rule.c1) ? rule.c1 : '#F8696B'; const c2 = HEX.test(rule.c2) ? rule.c2 : (t === 'cs3' ? '#FFEB84' : '#63BE7B');
      const c3 = HEX.test(rule.c3) ? rule.c3 : '#63BE7B';
      let mid = (lo + hi) / 2;
      if (t === 'cs3') { const s = nums.map((it) => it.n).sort((a, b) => a - b); const m = (s.length - 1) / 2; mid = (s[Math.floor(m)] + s[Math.ceil(m)]) / 2; }
      for (const it of nums) {
        let bg;
        if (hi === lo) bg = t === 'cs3' ? c2 : c1;
        else if (t === 'cs2') bg = mix(c1, c2, (it.n - lo) / (hi - lo));
        else if (it.n <= mid) bg = mid === lo ? c2 : mix(c1, c2, (it.n - lo) / (mid - lo));
        else bg = hi === mid ? c2 : mix(c2, c3, (it.n - mid) / (hi - mid));
        set(it, { bg: bg.toUpperCase() });
      }
      continue;
    }
    if (!Object.keys(f).length) continue;
    let test = null;
    if (t === 'dup' || t === 'uni') {
      const cnt = new Map();
      for (const it of items) { if (!it.t.trim()) continue; const k = fold(it.t.trim()); cnt.set(k, (cnt.get(k) || 0) + 1); }
      test = (it) => it.t.trim() !== '' && (cnt.get(fold(it.t.trim())) > 1) === (t === 'dup');
    } else if (t === 'top' || t === 'bot') {
      const nums = items.filter((it) => it.n != null && it.t.trim() !== '').map((it) => it.n).sort((a, b) => (t === 'top' ? b - a : a - b));
      let k = Math.floor(cfNum(rule.v) || 0);
      if (rule.p) k = Math.max(1, Math.floor((nums.length * k) / 100));
      if (!nums.length || k < 1) continue;
      const lim = nums[Math.min(k, nums.length) - 1];
      test = (it) => it.n != null && it.t.trim() !== '' && (t === 'top' ? it.n >= lim : it.n <= lim);
    } else if (t === 'avga' || t === 'avgb') {
      const nums = items.filter((it) => it.n != null && it.t.trim() !== '').map((it) => it.n);
      if (!nums.length) continue;
      const avg = nums.reduce((a, b) => a + b, 0) / nums.length;
      test = (it) => it.n != null && it.t.trim() !== '' && (t === 'avga' ? it.n > avg : it.n < avg);
    } else if (t === 'emp') test = (it) => !it.t.trim() && !it.err;
    else if (t === 'nemp') test = (it) => !!it.t.trim() || it.err;
    else if (t === 'err') test = (it) => it.err;
    else if (t === 'fx') {
      test = (it) => { const x = valAt(rule.v, it); return x === true || (typeof x === 'number' && x !== 0); };
    } else if (t === 'tx' || t === 'ntx' || t === 'ts' || t === 'te') {
      test = (it) => {
        const w = fold(valAt(rule.v, it)); const s = fold(it.t);
        if (t === 'tx') return w !== '' && s.includes(w);
        if (t === 'ntx') return !s.includes(w) || w === '';
        if (t === 'ts') return w !== '' && s.startsWith(w);
        return w !== '' && s.endsWith(w);
      };
    } else {
      // Comparaciones: con números si los dos lo son; si no, como texto (Igual y Distinto sin mayúsculas ni acentos)
      // Las celdas vacías no cuentan (en Excel, «menor que 5» pinta las vacías: acá no)
      test = (it) => {
        if (!it.t.trim() || it.err) return false;
        const a = valAt(rule.v, it); const na = cfNum(a);
        if (t === 'bt' || t === 'nb') {
          const b = valAt(rule.v2, it); const nb = cfNum(b);
          if (it.n == null || na == null || nb == null) return false;
          const inside = it.n >= Math.min(na, nb) && it.n <= Math.max(na, nb);
          return t === 'bt' ? inside : !inside;
        }
        let d;
        if (it.n != null && na != null) d = it.n - na;
        else {
          const x = fold(it.t.trim()); const y = fold(String(a == null ? '' : a).trim());
          if (t === 'eq') return x === y;
          if (t === 'ne') return x !== y;
          if (na != null || it.n != null) return false; // número contra texto: no
          d = x < y ? -1 : x > y ? 1 : 0;
        }
        return t === 'gt' ? d > 0 : t === 'ge' ? d >= 0 : t === 'lt' ? d < 0 : t === 'le' ? d <= 0 : t === 'eq' ? d === 0 : d !== 0;
      };
    }
    for (const it of items) { let ok = false; try { ok = test(it); } catch { ok = false; } if (ok) set(it, f); }
  }
  return out;
}

// Descripción corta de una regla («Mayor que 10», «Entre 1 y 5»…)
export function cfDesc(rule) {
  const T = cfTipo(rule.t);
  if (!T) return 'Regla desconocida';
  if (rule.t === 'top' || rule.t === 'bot') return `Los ${rule.v || '?'}${rule.p ? ' %' : ''} ${rule.t === 'top' ? 'mayores' : 'menores'}`;
  if (T[2] === 0) return T[1];
  if (T[2] === 2) return `${T[1]} ${rule.v || '?'} y ${rule.v2 || '?'}`;
  if (rule.t === 'fx') return `Fórmula ${rule.v || ''}`;
  return `${T[1]} ${['tx', 'ntx', 'ts', 'te'].includes(rule.t) ? `«${rule.v || ''}»` : rule.v || '?'}`;
}

// Insertar (d = +1) o eliminar (d = -1) n filas/columnas en «at»: los rangos se corren, agrandan o achican (como las
// combinadas); una regla sin rango que quede se va. shiftF corre las referencias de las fórmulas (main.js: shiftRefs).
export function cfShift(rules, axis, at, d, n, shiftF = null) {
  if (!Array.isArray(rules) || !rules.length) return rules;
  const out = [];
  for (const rule of rules) {
    const parts = [];
    for (const part of String(rule.r || '').replace(/\$/g, '').toUpperCase().split(/[,;]/)) {
      const p = part.trim();
      if (!p) continue;
      const whole = axis === 'r' ? /^[A-Z]{1,3}:[A-Z]{1,3}$/.test(p) : /^\d+:\d+$/.test(p);
      if (whole) { parts.push(p); continue; } // columnas enteras al insertar filas (y al revés): igual
      const R = cfRanges(p, 1e7, 1e5);
      if (!R || !R.length) continue;
      let { r1, r2, c1, c2 } = R[0];
      let a = axis === 'r' ? r1 : c1; let b = axis === 'r' ? r2 : c2;
      for (let i = 0; i < n; i++) {
        if (d > 0) { if (at <= a) { a++; b++; } else if (at <= b) b++; } else if (at < a) { a--; b--; } else if (at <= b) b--;
      }
      if (a > b) continue;
      if (axis === 'r') { r1 = a; r2 = b; } else { c1 = a; c2 = b; }
      const rowsOnly = /^\d+:\d+$/.test(p); const colsOnly = /^[A-Z]{1,3}:[A-Z]{1,3}$/.test(p);
      if (rowsOnly) parts.push(`${r1 + 1}:${r2 + 1}`);
      else if (colsOnly) parts.push(`${colName(c1)}:${colName(c2)}`);
      else parts.push(r1 === r2 && c1 === c2 ? ref(r1, c1) : `${ref(r1, c1)}:${ref(r2, c2)}`);
    }
    if (!parts.length) continue;
    const x = { ...rule, r: parts.join(', ') };
    if (shiftF) { for (const k of ['v', 'v2']) if (typeof x[k] === 'string' && x[k].trim()[0] === '=') x[k] = shiftF(x[k]); }
    out.push(x);
  }
  return out;
}

// ---------- .xlsx (ExcelJS) ----------
// Regla de la app → regla de ExcelJS (sin el rango). La fórmula «toEn» la pasa al inglés con «,».
const argb = (h) => `FF${h.slice(1).toUpperCase()}`;
function dxf(rule) {
  const st = {};
  const font = {};
  if (HEX.test(rule.fc)) font.color = { argb: argb(rule.fc) };
  if (rule.b) font.bold = true;
  if (rule.i) font.italic = true;
  if (rule.s) font.strike = true;
  if (Object.keys(font).length) st.font = font;
  if (HEX.test(rule.bg)) st.fill = { type: 'pattern', pattern: 'solid', bgColor: { argb: argb(rule.bg) }, fgColor: { argb: argb(rule.bg) } };
  return st;
}
const quoteTxt = (s) => `"${String(s == null ? '' : s).replace(/"/g, '""')}"`;
// Valor de una comparación para el .xlsx: número, fórmula o texto entre comillas
function xVal(v, toEn) {
  const s = String(v == null ? '' : v).trim();
  if (s.length > 1 && s[0] === '=') return toEn(s).slice(1);
  const n = cfNum(s);
  if (n != null) return String(n); // números y fechas (como número de serie, igual que Excel)
  return quoteTxt(s);
}
// absRanges: los rangos de la regla con «$» (para Repetidos y Únicos, que van como fórmula con CONTAR.SI)
export function cfToExcel(rule, firstRef, toEn, priority, absRanges = null) {
  const t = rule.t; const style = dxf(rule);
  const OP = { gt: 'greaterThan', ge: 'greaterThanOrEqual', lt: 'lessThan', le: 'lessThanOrEqual', eq: 'equal', ne: 'notEqual', bt: 'between', nb: 'notBetween' };
  if (OP[t]) return { type: 'cellIs', operator: OP[t], formulae: t === 'bt' || t === 'nb' ? [xVal(rule.v, toEn), xVal(rule.v2, toEn)] : [xVal(rule.v, toEn)], style, priority };
  // Texto: como fórmula (ExcelJS no escribe el texto de «contiene» ni «empieza con»; la fórmula la entiende todo Excel y
  // al importar se reconoce)
  if (t === 'tx' || t === 'ntx' || t === 'ts' || t === 'te') {
    const q = quoteTxt(rule.v);
    const f = t === 'tx' ? `NOT(ISERROR(SEARCH(${q},${firstRef})))` : t === 'ntx' ? `ISERROR(SEARCH(${q},${firstRef}))`
      : t === 'ts' ? `LEFT(${firstRef},LEN(${q}))=${q}` : `RIGHT(${firstRef},LEN(${q}))=${q}`;
    return { type: 'expression', formulae: [f], style, priority };
  }
  // Vacías, no vacías y errores: también como fórmula (ExcelJS les pone un «operator» que Excel no admite)
  if (t === 'emp') return { type: 'expression', formulae: [`LEN(TRIM(${firstRef}))=0`], style, priority };
  if (t === 'nemp') return { type: 'expression', formulae: [`LEN(TRIM(${firstRef}))>0`], style, priority };
  if (t === 'err') return { type: 'expression', formulae: [`ISERROR(${firstRef})`], style, priority };
  if (t === 'dup' || t === 'uni') { // ExcelJS no escribe «duplicateValues»: va como fórmula (se reconoce al importar)
    const cnt = (absRanges && absRanges.length ? absRanges : [firstRef]).map((x) => `COUNTIF(${x},${firstRef})`);
    const sum = cnt.length > 1 ? `(${cnt.join('+')})` : cnt[0];
    return { type: 'expression', formulae: [`${sum}${t === 'dup' ? '>1' : '=1'}`], style, priority };
  }
  if (t === 'top' || t === 'bot') return { type: 'top10', rank: Math.max(1, Math.floor(cfNum(rule.v) || 10)), percent: !!rule.p, bottom: t === 'bot', style, priority };
  if (t === 'avga' || t === 'avgb') return { type: 'aboveAverage', aboveAverage: t === 'avga', style, priority };
  if (t === 'fx') return { type: 'expression', formulae: [toEn(String(rule.v || '=FALSO')).slice(1)], style, priority };
  if (t === 'cs2' || t === 'cs3') {
    const c1 = HEX.test(rule.c1) ? rule.c1 : '#F8696B'; const c2 = HEX.test(rule.c2) ? rule.c2 : (t === 'cs3' ? '#FFEB84' : '#63BE7B'); const c3 = HEX.test(rule.c3) ? rule.c3 : '#63BE7B';
    return t === 'cs2'
      ? { type: 'colorScale', cfvo: [{ type: 'min' }, { type: 'max' }], color: [{ argb: argb(c1) }, { argb: argb(c2) }], priority }
      : { type: 'colorScale', cfvo: [{ type: 'min' }, { type: 'percentile', value: 50 }, { type: 'max' }], color: [{ argb: argb(c1) }, { argb: argb(c2) }, { argb: argb(c3) }], priority };
  }
  if (t === 'db') return { type: 'dataBar', cfvo: [{ type: 'min' }, { type: 'max' }], color: { argb: argb(HEX.test(rule.dc) ? rule.dc : '#638EC6') }, gradient: false, priority };
  return null;
}
// Regla de ExcelJS → regla de la app (o null si no se entiende). toEs pasa una fórmula del .xlsx al castellano.
const hexOf = (c) => (c && typeof c.argb === 'string' && /^[0-9A-F]{8}$/i.test(c.argb) ? `#${c.argb.slice(2).toUpperCase()}` : null);
function fromStyle(st, o) {
  if (!st) return o;
  const f = st.font || {};
  const fc = hexOf(f.color); if (fc) o.fc = fc;
  if (f.bold) o.b = 1;
  if (f.italic) o.i = 1;
  if (f.strike) o.s = 1;
  const fill = st.fill || {};
  const bg = hexOf(fill.bgColor) || hexOf(fill.fgColor); if (bg) o.bg = bg;
  return o;
}
function unVal(f, toEs) {
  const s = String(f == null ? '' : f).trim();
  if (/^".*"$/.test(s)) return s.slice(1, -1).replace(/""/g, '"');
  if (/^-?\d+(\.\d+)?(E[-+]?\d+)?$/i.test(s)) return String(Number(s)).replace('.', ',');
  return toEs(`=${s}`);
}
export function cfFromExcel(x, rangeText, toEs) {
  if (!x || !x.type) return null;
  const o = { r: rangeText };
  const IS = { greaterThan: 'gt', greaterThanOrEqual: 'ge', lessThan: 'lt', lessThanOrEqual: 'le', equal: 'eq', notEqual: 'ne', between: 'bt', notBetween: 'nb' };
  if (x.type === 'cellIs' && IS[x.operator]) {
    o.t = IS[x.operator];
    const fs = x.formulae || [];
    o.v = unVal(fs[0], toEs);
    if (o.t === 'bt' || o.t === 'nb') o.v2 = unVal(fs[1], toEs);
  } else if (x.type === 'containsText' && ['containsBlanks', 'notContainsBlanks', 'containsErrors'].includes(x.operator)) {
    o.t = { containsBlanks: 'emp', notContainsBlanks: 'nemp', containsErrors: 'err' }[x.operator];
  } else if (['containsText', 'notContainsText', 'beginsWith', 'endsWith'].includes(x.type)) {
    const op = x.type === 'containsText' ? x.operator || 'containsText' : x.type;
    o.t = { containsText: 'tx', notContainsText: 'ntx', notContains: 'ntx', beginsWith: 'ts', endsWith: 'te' }[op];
    if (!o.t) return null;
    const m = /"((?:[^"]|"")*)"/.exec(String((x.formulae || [])[0] || ''));
    o.v = x.text != null ? String(x.text) : m ? m[1].replace(/""/g, '"') : '';
  } else if (x.type === 'containsBlanks') o.t = 'emp';
  else if (x.type === 'notContainsBlanks') o.t = 'nemp';
  else if (x.type === 'containsErrors') o.t = 'err';
  else if (x.type === 'duplicateValues') o.t = 'dup';
  else if (x.type === 'uniqueValues') o.t = 'uni';
  else if (x.type === 'top10') { o.t = x.bottom ? 'bot' : 'top'; o.v = String(x.rank || 10); if (x.percent) o.p = 1; } else if (x.type === 'aboveAverage') o.t = x.aboveAverage === false ? 'avgb' : 'avga';
  else if (x.type === 'expression') {
    // Las que escribe la app (texto, repetidos, únicos) se reconocen; las demás quedan como fórmula
    const f = String((x.formulae || [])[0] || 'FALSE').replace(/^=/, '');
    const REF = '\\$?[A-Z]{1,3}\\$?\\d+'; const Q = '"((?:[^"]|"")*)"';
    const un = (z) => z.replace(/""/g, '"');
    let m;
    if ((m = new RegExp(`^LEN\\(TRIM\\(${REF}\\)\\)(=0|>0)$`, 'i').exec(f))) o.t = m[1] === '=0' ? 'emp' : 'nemp';
    else if (new RegExp(`^ISERROR\\(${REF}\\)$`, 'i').test(f)) o.t = 'err';
    else if ((m = new RegExp(`^NOT\\(ISERROR\\(SEARCH\\(${Q},${REF}\\)\\)\\)$`, 'i').exec(f))) { o.t = 'tx'; o.v = un(m[1]); } else if ((m = new RegExp(`^ISERROR\\(SEARCH\\(${Q},${REF}\\)\\)$`, 'i').exec(f))) { o.t = 'ntx'; o.v = un(m[1]); } else if ((m = new RegExp(`^(LEFT|RIGHT)\\(${REF},LEN\\(${Q}\\)\\)=${Q}$`, 'i').exec(f)) && m[2] === m[3]) { o.t = /^L/i.test(m[1]) ? 'ts' : 'te'; o.v = un(m[2]); } else if ((m = /^\(?COUNTIF\([^()]*\)(?:\+COUNTIF\([^()]*\))*\)?(>1|=1)$/i.exec(f))) o.t = m[1] === '>1' ? 'dup' : 'uni';
    else { o.t = 'fx'; o.v = toEs(`=${f}`); }
  } else if (x.type === 'colorScale') {
    const cs = (x.color || []).map(hexOf);
    if (cs.length === 3) { o.t = 'cs3'; [o.c1, o.c2, o.c3] = cs; } else { o.t = 'cs2'; [o.c1, o.c2] = cs; }
    for (const k of ['c1', 'c2', 'c3']) if (!o[k]) delete o[k];
    return o;
  } else if (x.type === 'dataBar') { o.t = 'db'; const c = hexOf(x.color); if (c) o.dc = c; return o; } else return null;
  fromStyle(x.style, o);
  return cfHasFmt(o) ? o : { ...o, bg: '#FFC7CE', fc: '#9C0006' };
}

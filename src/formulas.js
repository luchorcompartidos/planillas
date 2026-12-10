// Motor de fórmulas propio (Etapa 4a, v0.0.18). Una celda cuyo texto empieza con «=» es una fórmula: el texto se
// guarda tal cual en cells (así entra sola en la sincronización por celda con Yjs) y el resultado se calcula al mostrarla.
// En la app se escriben como en Excel en español: nombres en castellano (SUMA, IZQUIERDA…), «;» entre argumentos y coma
// decimal (también se acepta el punto, y los nombres en inglés). Al exportar al .xlsx van en inglés con «,» (Excel
// recalcula); al importar se traducen al castellano. Referencias A1, $A$1, rangos A1:B5, columnas A:A y filas 1:3.
// Operadores: + - * / ^ & = <> < > <= >= y % (por ciento). Errores como Excel: #¡REF!, #¡VALOR!, #¿NOMBRE?, #¡DIV/0!,
// #¡NUM!, #N/D; además #¡CIRCULAR! (la fórmula usa su propio resultado) y #¡ERROR! (fórmula mal escrita).
import { parseRef, ref, colName, toNumber, toDate, dateSerial, serialDate } from './refs.js';
import { fmtGeneral, formatNumber, fromSpanishFmt, isDateNf } from './formato.js';

export class FErr {
  constructor(code, msg = '') { this.code = code; this.msg = msg; }
  toString() { return this.code; }
}
export const E = {
  REF: '#¡REF!', VALOR: '#¡VALOR!', NOMBRE: '#¿NOMBRE?', DIV0: '#¡DIV/0!', NUM: '#¡NUM!', ND: '#N/D', NULO: '#¡NULO!',
  CIRC: '#¡CIRCULAR!', ERROR: '#¡ERROR!',
};
const ERR_EN = { '#¡REF!': '#REF!', '#¡VALOR!': '#VALUE!', '#¿NOMBRE?': '#NAME?', '#¡DIV/0!': '#DIV/0!', '#¡NUM!': '#NUM!', '#N/D': '#N/A', '#¡NULO!': '#NULL!' };
const ERR_ES = Object.fromEntries(Object.entries(ERR_EN).map(([a, b]) => [b, a]));
const isErr = (v) => v instanceof FErr;
export const isFormula = (raw) => typeof raw === 'string' && raw.length > 1 && raw[0] === '=';

/* ---------- Funciones ---------- */
// es: nombre en la app; en: nombre en Excel (.xlsx); args: ayuda; d: descripción (lista de funciones de la barra «fx»)
export const FUNCS = [
  { es: 'SUMA', en: 'SUM', g: 'Números', args: 'número1; [número2]; …', d: 'Suma números o rangos' },
  { es: 'PROMEDIO', en: 'AVERAGE', g: 'Números', args: 'número1; [número2]; …', d: 'Promedio de los números' },
  { es: 'MIN', en: 'MIN', g: 'Números', args: 'número1; [número2]; …', d: 'El menor número' },
  { es: 'MAX', en: 'MAX', g: 'Números', args: 'número1; [número2]; …', d: 'El mayor número' },
  { es: 'CONTAR', en: 'COUNT', g: 'Números', args: 'valor1; [valor2]; …', d: 'Cuántas celdas tienen números' },
  { es: 'CONTARA', en: 'COUNTA', g: 'Números', args: 'valor1; [valor2]; …', d: 'Cuántas celdas no están vacías' },
  { es: 'REDONDEAR', en: 'ROUND', g: 'Números', args: 'número; decimales', d: 'Redondea a esos decimales' },
  { es: 'ENTERO', en: 'INT', g: 'Números', args: 'número', d: 'Redondea hacia abajo al entero' },
  { es: 'ABS', en: 'ABS', g: 'Números', args: 'número', d: 'Valor absoluto (sin signo)' },
  { es: 'SUMAR.SI', rg: 1, en: 'SUMIF', g: 'Condicionales', args: 'rango; criterio; [rango_suma]', d: 'Suma lo que cumple, ej. ">1000" o "Bebidas"' },
  { es: 'CONTAR.SI', rg: 1, en: 'COUNTIF', g: 'Condicionales', args: 'rango; criterio', d: 'Cuenta lo que cumple (también "<>x", "a*")' },
  { es: 'PROMEDIO.SI', rg: 1, en: 'AVERAGEIF', g: 'Condicionales', args: 'rango; criterio; [rango_promedio]', d: 'Promedio de lo que cumple' },
  { es: 'SUMAR.SI.CONJUNTO', rg: 1, en: 'SUMIFS', g: 'Condicionales', args: 'rango_suma; rango1; criterio1; [rango2; criterio2]; …', d: 'Suma lo que cumple todos los criterios' },
  { es: 'CONTAR.SI.CONJUNTO', rg: 1, en: 'COUNTIFS', g: 'Condicionales', args: 'rango1; criterio1; [rango2; criterio2]; …', d: 'Cuenta lo que cumple todos los criterios' },
  { es: 'BUSCARV', rg: 1, en: 'VLOOKUP', g: 'Búsqueda', args: 'buscado; rango; columna; [ordenado]', d: 'Busca en la 1.ª columna (FALSO = exacto)' },
  { es: 'BUSCARX', rg: 1, en: 'XLOOKUP', x: 1, g: 'Búsqueda', args: 'buscado; donde_buscar; que_devolver; [si_no_está]; [modo]; [orden]', d: 'Busca y devuelve (Excel 2021/365 y Sheets)' },
  { es: 'COINCIDIR', rg: 1, en: 'MATCH', g: 'Búsqueda', args: 'buscado; rango; [tipo]', d: 'Posición de lo buscado (0 = exacto)' },
  { es: 'INDICE', rg: 1, en: 'INDEX', g: 'Búsqueda', args: 'rango; fila; [columna]', d: 'El valor de esa fila y columna del rango' },
  { es: 'SI', en: 'IF', g: 'Lógicas', args: 'condición; si_verdadero; [si_falso]', d: 'Un valor u otro según la condición' },
  { es: 'SI.ERROR', en: 'IFERROR', g: 'Lógicas', args: 'valor; si_error', d: 'Otro valor si hay un error' },
  { es: 'Y', en: 'AND', g: 'Lógicas', args: 'lógico1; [lógico2]; …', d: 'VERDADERO si todas lo son' },
  { es: 'O', en: 'OR', g: 'Lógicas', args: 'lógico1; [lógico2]; …', d: 'VERDADERO si alguna lo es' },
  { es: 'NO', en: 'NOT', g: 'Lógicas', args: 'lógico', d: 'Invierte VERDADERO y FALSO' },
  { es: 'LARGO', en: 'LEN', g: 'Texto', args: 'texto', d: 'Cantidad de caracteres' },
  { es: 'CONCATENAR', en: 'CONCATENATE', g: 'Texto', args: 'texto1; [texto2]; …', d: 'Une textos (también con &)' },
  { es: 'CONCAT', en: 'CONCAT', x: 1, g: 'Texto', args: 'texto1; [texto2]; …', d: 'Une textos y rangos (Excel 2019+ y Sheets)' },
  { es: 'UNIRCADENAS', en: 'TEXTJOIN', x: 1, g: 'Texto', args: 'separador; ignorar_vacías; texto1; …', d: 'Une con un separador (Excel 2019+ y Sheets)' },
  { es: 'IZQUIERDA', en: 'LEFT', g: 'Texto', args: 'texto; [cantidad]', d: 'Los primeros caracteres' },
  { es: 'DERECHA', en: 'RIGHT', g: 'Texto', args: 'texto; [cantidad]', d: 'Los últimos caracteres' },
  { es: 'EXTRAE', en: 'MID', g: 'Texto', args: 'texto; posición; cantidad', d: 'Caracteres desde una posición' },
  { es: 'MAYUSC', en: 'UPPER', g: 'Texto', args: 'texto', d: 'Todo en mayúsculas' },
  { es: 'MINUSC', en: 'LOWER', g: 'Texto', args: 'texto', d: 'Todo en minúsculas' },
  { es: 'NOMPROPIO', en: 'PROPER', g: 'Texto', args: 'texto', d: 'Primera Letra De Cada Palabra' },
  { es: 'ESPACIOS', en: 'TRIM', g: 'Texto', args: 'texto', d: 'Saca los espacios de más' },
  { es: 'SUSTITUIR', en: 'SUBSTITUTE', g: 'Texto', args: 'texto; viejo; nuevo; [cuál]', d: 'Reemplaza un texto por otro' },
  { es: 'ENCONTRAR', en: 'FIND', g: 'Texto', args: 'buscado; texto; [desde]', d: 'Posición (distingue mayúsculas)' },
  { es: 'HALLAR', en: 'SEARCH', g: 'Texto', args: 'buscado; texto; [desde]', d: 'Posición (sin mayúsculas; ? y *)' },
  { es: 'REPETIR', en: 'REPT', g: 'Texto', args: 'texto; veces', d: 'Repite un texto' },
  { es: 'TEXTO', en: 'TEXT', g: 'Texto', args: 'valor; "formato"', d: 'Número con formato, ej. "#.##0,00"' },
  { es: 'VALOR', en: 'VALUE', g: 'Texto', args: 'texto', d: 'Pasa un texto a número' },
  { es: 'HOY', en: 'TODAY', g: 'Fechas', args: '', d: 'La fecha de hoy' },
  { es: 'AHORA', en: 'NOW', g: 'Fechas', args: '', d: 'La fecha y la hora de ahora' },
  { es: 'FECHA', en: 'DATE', g: 'Fechas', args: 'año; mes; día', d: 'Arma una fecha' },
  { es: 'DIA', en: 'DAY', g: 'Fechas', args: 'fecha', d: 'El día del mes (1 a 31)' },
  { es: 'MES', en: 'MONTH', g: 'Fechas', args: 'fecha', d: 'El mes (1 a 12)' },
  { es: 'AÑO', en: 'YEAR', g: 'Fechas', args: 'fecha', d: 'El año' },
];
// rg: una celda sola cuenta como rango. x: función nueva de Excel (en el .xlsx va con el prefijo «_xlfn.»; en un Excel más viejo se ve #¿NOMBRE?)
const fold = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
const BY_ES = new Map(FUNCS.map((f) => [fold(f.es), f]));
const BY_EN = new Map(FUNCS.map((f) => [f.en, f]));
// Nombre escrito (castellano o inglés, con o sin acentos, mayúsculas o no) → función
const lookupFn = (name) => { const u = fold(name).replace(/^_XLFN\./, ''); return BY_ES.get(u) || BY_EN.get(u) || null; };

/* ---------- Lectura de la fórmula (tokens) ---------- */
const ERR_LIT = /^#(¡?REF!|¡?VALOR!|VALUE!|¿?NOMBRE\?|NAME\?|¡?DIV\/0!|¡?NUM!|N\/[AD]|¡?NULO!|NULL!)/i;
const ID = /^\$?[A-Za-z_À-ſ][A-Za-z0-9_.À-ſ$]*/;
const REF_RE = /^(\$?)([A-Za-z]{1,3})(\$?)(\d{1,7})$/;
// Referencia a otra planilla (v0.2.5): el token «sheet» lleva f (planilla) y sn (hoja); su n empieza con XF, así nunca
// coincide con una hoja de la misma planilla (renombrar, borrar, insertar filas no la tocan) y no viaja al .xlsx.
const XF = '\u0001';
// lang 'es': «;» separa argumentos (y «,» que no está entre dígitos); coma o punto decimal. 'en': «,» separa; punto decimal.
function tokenize(src, lang) {
  const t = []; let i = 0;
  const push = (type, text, extra) => t.push({ type, text, ...extra });
  while (i < src.length) {
    const rest = src.slice(i); const ch = src[i];
    let m;
    if (/\s/.test(ch)) { m = /^\s+/.exec(rest); push('ws', m[0]); i += m[0].length; continue; }
    if (ch === '"') {
      let j = i + 1; let v = '';
      for (;;) {
        if (j >= src.length) throw new FErr(E.ERROR, 'Falta cerrar las comillas');
        if (src[j] === '"') { if (src[j + 1] === '"') { v += '"'; j += 2; continue; } break; }
        v += src[j]; j++;
      }
      push('str', src.slice(i, j + 1), { v }); i = j + 1; continue;
    }
    if (ch === "'") { // 'Otra hoja'!A1 (v0.0.28: otra hoja del archivo; '' = una comilla dentro del nombre)
      let j = i + 1; let n = '';
      for (;;) {
        if (j >= src.length) throw new FErr(E.ERROR, 'Comilla simple sin cerrar');
        if (src[j] === "'") { if (src[j + 1] === "'") { n += "'"; j += 2; continue; } break; }
        n += src[j]; j++;
      }
      if (src[j + 1] !== '!') throw new FErr(E.ERROR, 'Después del nombre de la hoja entre comillas va «!» (ej. \'Mi hoja\'!A1)');
      const fm = /^\[([^\]]+)\](.+)$/.exec(n); // v0.2.5: '[Otra planilla]Hoja1'!A1
      push('sheet', src.slice(i, j + 2), fm ? { n: XF + n, f: fm[1], sn: fm[2] } : { n }); i = j + 2; continue;
    }
    if (ch === '[' && (m = /^\[([^\]'!]+)\]([A-Za-z_À-ſ][A-Za-z0-9_.À-ſ]*)!/.exec(rest))) { // v0.2.5: [Planilla]Hoja1!A1
      push('sheet', m[0], { n: `${XF}[${m[1]}]${m[2]}`, f: m[1], sn: m[2] }); i += m[0].length; continue;
    }
    if ((m = ERR_LIT.exec(rest))) { push('err', m[0], { v: ERR_ES[m[0].toUpperCase()] || m[0].toUpperCase().replace(/^#(?=REF|VALOR|DIV|NUM|NULO)/, '#¡').replace(/^#(?=NOMBRE)/, '#¿') }); i += m[0].length; continue; }
    if ((m = /^(\$?)(\d{1,7}):(\$?)(\d{1,7})(?![\d.,A-Za-z])/.exec(rest))) { push('rows', m[0], { a: { r: +m[2] - 1, ra: !!m[1] }, b: { r: +m[4] - 1, ra: !!m[3] } }); i += m[0].length; continue; }
    if ((m = /^(\$?)([A-Za-z]{1,3}):(\$?)([A-Za-z]{1,3})(?![A-Za-z0-9_(.])/.exec(rest))) {
      const a = parseRef(`${m[2]}1`); const b = parseRef(`${m[4]}1`);
      push('cols', m[0], { a: { c: a.c, ca: !!m[1] }, b: { c: b.c, ca: !!m[3] } }); i += m[0].length; continue;
    }
    if ((m = (lang === 'es' ? /^(\d+([.,]\d+)?|[.,]\d+)([eE][-+]?\d+)?/ : /^(\d+(\.\d+)?|\.\d+)([eE][-+]?\d+)?/).exec(rest))) {
      push('num', m[0], { v: Number(m[0].replace(',', '.')) }); i += m[0].length; continue;
    }
    if ((m = ID.exec(rest))) {
      const w = m[0]; let j = i + w.length;
      while (j < src.length && /\s/.test(src[j])) j++;
      const nx = src[j];
      const rm = REF_RE.exec(w);
      if (nx === '(' && !w.includes('$')) push('fn', w);
      else if (src[i + w.length] === '!') { push('sheet', `${w}!`, { n: w }); i += w.length + 1; continue; } else if (rm) {
        const p = parseRef(`${rm[2]}${rm[4]}`);
        push('ref', w, { r: p.r, c: p.c, ra: !!rm[3], ca: !!rm[1] });
      } else if (/^(VERDADERO|FALSO|TRUE|FALSE)$/i.test(w)) push('bool', w, { v: /^(VERDADERO|TRUE)$/i.test(w) });
      else push('name', w);
      i += w.length; continue;
    }
    if ((m = /^(<=|>=|<>|[-+*/^&=<>%:])/.exec(rest))) { push('op', m[0]); i += m[0].length; continue; }
    if (ch === '(' || ch === ')') { push(ch, ch); i++; continue; }
    if (ch === ';' || (ch === ',' && lang === 'es') || (ch === ',' && lang === 'en')) { push('sep', ch); i++; continue; }
    if (ch === '{') throw new FErr(E.ERROR, 'Las matrices ({…}) todavía no están en la app');
    throw new FErr(E.ERROR, `Carácter que no se entiende: «${ch}»`);
  }
  return t;
}

/* ---------- Árbol de la fórmula ---------- */
// Precedencias (como Excel): comparación < & < + - < * / < ^ < signo < %
const BIN = { '=': 1, '<>': 1, '<': 1, '>': 1, '<=': 1, '>=': 1, '&': 2, '+': 3, '-': 3, '*': 4, '/': 4, '^': 5 };
function parseTokens(tokens) {
  const tk = tokens.filter((x) => x.type !== 'ws');
  let p = 0;
  const peek = () => tk[p]; const next = () => tk[p++];
  const fail = (m) => { throw new FErr(E.ERROR, m); };
  function primary() {
    const x = next();
    if (!x) fail('La fórmula está incompleta');
    if (x.type === 'num') return { t: 'n', v: x.v };
    if (x.type === 'str') return { t: 's', v: x.v };
    if (x.type === 'bool') return { t: 'b', v: x.v };
    if (x.type === 'err') return { t: 'e', v: x.v };
    if (x.type === 'sheet') { // Hoja2!A1, Hoja2!A1:B5, Hoja2!A:A, Hoja2!1:3 (v0.0.28)
      const y = peek();
      if (!y || (y.type !== 'ref' && y.type !== 'rows' && y.type !== 'cols')) fail(`Después de «${x.text}» va una celda o un rango (ej. ${x.text}A1)`);
      const node = primary();
      return x.f != null ? { ...node, sh: x.sn, fl: x.f } : { ...node, sh: x.n };
    }
    if (x.type === 'name') return { t: 'x', v: new FErr(E.NOMBRE, `No se reconoce «${x.text}» (¿faltan las comillas de un texto?)`) };
    if (x.type === 'rows') return { t: 'rng', r1: Math.min(x.a.r, x.b.r), r2: Math.max(x.a.r, x.b.r), c1: 0, c2: Infinity };
    if (x.type === 'cols') return { t: 'rng', r1: 0, r2: Infinity, c1: Math.min(x.a.c, x.b.c), c2: Math.max(x.a.c, x.b.c) };
    if (x.type === 'ref') {
      if (peek() && peek().type === 'op' && peek().text === ':' && tk[p + 1] && tk[p + 1].type === 'ref') {
        p++; const y = next();
        return { t: 'rng', r1: Math.min(x.r, y.r), r2: Math.max(x.r, y.r), c1: Math.min(x.c, y.c), c2: Math.max(x.c, y.c) };
      }
      return { t: 'ref', r: x.r, c: x.c };
    }
    if (x.type === 'fn') {
      if (next()?.type !== '(') fail('Falta «(»');
      const args = [];
      if (peek() && peek().type === ')') { p++; } else {
        for (;;) {
          if (peek() && (peek().type === 'sep' || peek().type === ')')) args.push({ t: 'empty' }); else args.push(expr(0));
          const s = next();
          if (!s) fail('Falta cerrar el paréntesis');
          if (s.type === ')') break;
          if (s.type !== 'sep') fail('Falta un «;» entre los argumentos');
        }
      }
      const f = lookupFn(x.text);
      if (!f) return { t: 'x', v: new FErr(E.NOMBRE, `La función «${x.text.toUpperCase()}» no existe o todavía no está en la app`) };
      return { t: 'fn', f, args };
    }
    if (x.type === '(') { const e = expr(0); if (next()?.type !== ')') fail('Falta cerrar el paréntesis'); return e; }
    if (x.type === 'op' && (x.text === '-' || x.text === '+')) { const a = unary(); return x.text === '-' ? { t: 'neg', a } : a; }
    return fail(`No se esperaba «${x.text}»`);
  }
  function unary() {
    let a = primary();
    while (peek() && peek().type === 'op' && peek().text === '%') { p++; a = { t: 'pct', a }; }
    return a;
  }
  function expr(min) {
    let a = unary();
    for (;;) {
      const o = peek();
      if (!o || o.type !== 'op' || !BIN[o.text] || BIN[o.text] <= min) break; // izquierda a derecha, como Excel
      p++;
      const b = expr(BIN[o.text]);
      a = { t: 'bin', op: o.text, a, b };
    }
    return a;
  }
  const out = expr(0);
  if (p < tk.length) fail(`Sobra «${tk[p].text}»`);
  return out;
}
const astCache = new Map();
export function parseFormula(raw) {
  let a = astCache.get(raw);
  if (a) return a;
  try { a = parseTokens(tokenize(raw.slice(1), 'es')); } catch (e) { a = { t: 'x', v: e instanceof FErr ? e : new FErr(E.ERROR, 'La fórmula está mal escrita') }; }
  if (astCache.size > 5000) astCache.clear();
  astCache.set(raw, a);
  return a;
}

/* ---------- Valores y conversiones ---------- */
// Valor de una celda escrita a mano: número (también "50%" = 0,5), VERDADERO/FALSO o texto
export function literal(raw) {
  const n = toNumber(raw);
  if (n) return n.n;
  if (raw === 'VERDADERO') return true;
  if (raw === 'FALSO') return false;
  return raw;
}
function num(v) {
  if (isErr(v)) return v;
  if (v == null) return 0;
  if (typeof v === 'number') return v;
  if (typeof v === 'boolean') return v ? 1 : 0;
  const s = String(v).trim();
  const n = toNumber(s);
  if (n) return n.n;
  const d = toDate(s);
  if (d) return dateSerial(d.date);
  return new FErr(E.VALOR, `«${s.length > 20 ? `${s.slice(0, 20)}…` : s}» no es un número`);
}
export function str(v) {
  if (v == null) return '';
  if (typeof v === 'number') return fmtGeneral(v);
  if (typeof v === 'boolean') return v ? 'VERDADERO' : 'FALSO';
  return String(v);
}
function bool(v) {
  if (isErr(v)) return v;
  if (v == null) return false;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  const u = String(v).trim().toUpperCase();
  if (u === 'VERDADERO' || u === 'TRUE') return true;
  if (u === 'FALSO' || u === 'FALSE') return false;
  return new FErr(E.VALOR, `«${v}» no es VERDADERO ni FALSO`);
}
const isRange = (v) => v && v.rng === true;
// Rango en un lugar donde va un solo valor: solo si es de una celda
function scalar(v) {
  if (!isRange(v)) return v;
  if (v.h === 1 && v.w === 1) return v.first;
  return new FErr(E.VALOR, 'Un rango donde va un solo valor (usá SUMA, CONTAR, …)');
}
const typeRank = (v) => (typeof v === 'number' ? 0 : typeof v === 'string' ? 1 : 2);
const collator = new Intl.Collator('es', { sensitivity: 'base' });
function compare(a, b) {
  if (a == null) a = typeof b === 'string' ? '' : typeof b === 'boolean' ? false : 0;
  if (b == null) b = typeof a === 'string' ? '' : typeof a === 'boolean' ? false : 0;
  const ta = typeRank(a); const tb = typeRank(b);
  if (ta !== tb) return ta - tb;
  if (ta === 1) return collator.compare(a, b);
  return a === b ? 0 : a < b ? -1 : 1;
}

/* ---------- Evaluación ---------- */
const round = (n, d) => { const f = 10 ** d; return (Math.sign(n) * Math.round(Number((Math.abs(n) * f).toPrecision(15)))) / f; };
// Valores para las funciones que suman/cuentan: de los rangos, los que hay; de los argumentos sueltos, el valor
function eachVal(args, fn) {
  for (const a of args) {
    if (isRange(a)) { for (const v of a.vals) { const r = fn(v, true); if (r) return r; } } else { const r = fn(a, false); if (r) return r; }
  }
  return null;
}
function numbers(args) {
  const out = [];
  const err = eachVal(args, (v, inRange) => {
    if (isErr(v)) return v;
    if (inRange) { if (typeof v === 'number') out.push(v); return null; }
    if (v === undefined) return null; // argumento vacío
    const n = num(v);
    if (isErr(n)) return n;
    out.push(n); return null;
  });
  return err || out;
}
const need = (args, min, max) => (args.length < min || args.length > max ? new FErr(E.VALOR, `Cantidad de argumentos: ${min === max ? min : `de ${min} a ${max === Infinity ? 'muchos' : max}`}`) : null);
const S = (a, i, def = '') => { const v = a[i]; if (v === undefined) return def; const x = scalar(v); return isErr(x) ? x : str(x); };
const N = (a, i, def = 0) => { const v = a[i]; if (v === undefined) return def; return num(scalar(v)); };
const firstErr = (...xs) => xs.find(isErr);

// Comodines de Excel: ? = un carácter, * = cualquier cantidad, ~ = el siguiente va tal cual (HALLAR, criterios, búsquedas)
function wildSrc(f) {
  let re = '';
  for (let i = 0; i < f.length; i++) {
    const ch = f[i];
    if (ch === '~' && (f[i + 1] === '?' || f[i + 1] === '*' || f[i + 1] === '~')) { re += `\\${f[i + 1]}`; i++; } else if (ch === '?') re += '[\\s\\S]'; else if (ch === '*') re += '[\\s\\S]*?'; else re += ch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }
  return re;
}
const hasWild = (s) => /[?*~]/.test(s);
const up = (s) => s.toLocaleUpperCase('es');
// Número de una celda para comparar con un criterio numérico (una fecha escrita «dd/mm/aaaa» cuenta como fecha)
function numOf(v) {
  if (typeof v === 'number') return v;
  if (typeof v === 'string') { const n = toNumber(v); if (n) return n.n; const d = toDate(v); if (d) return dateSerial(d.date); }
  return null;
}
// Criterio de SUMAR.SI, CONTAR.SI…: 5, "5", ">1000", "<>x", "a*", "", "<>", ">=01/01/2026" → función (valor) → sí/no
function criterion(c) {
  if (isErr(c)) return c;
  if (c == null) c = '';
  if (typeof c === 'number') return (v) => numOf(v) === c;
  if (typeof c === 'boolean') return (v) => v === c;
  const m = /^(<=|>=|<>|<|>|=)?([\s\S]*)$/.exec(String(c));
  const op = m[1] || '='; const rest = m[2];
  const nOp = toNumber(rest)?.n ?? (toDate(rest) ? dateSerial(toDate(rest).date) : null);
  const cmpOk = (d) => ({ '=': d === 0, '<>': d !== 0, '<': d < 0, '>': d > 0, '<=': d <= 0, '>=': d >= 0 }[op]);
  if (nOp != null) {
    return (v) => {
      if (isErr(v)) return false;
      const x = numOf(v);
      if (x == null) return op === '<>';
      return cmpOk(x === nOp ? 0 : x < nOp ? -1 : 1);
    };
  }
  if (rest === '') {
    if (op === '=') return (v) => v == null || v === '';
    if (op === '<>') return (v) => v != null && v !== '';
    return () => false;
  }
  const B = /^(VERDADERO|TRUE)$/i.test(rest) ? true : /^(FALSO|FALSE)$/i.test(rest) ? false : null;
  if (B != null && (op === '=' || op === '<>')) return (v) => (v === B) === (op === '=');
  if (op === '=' || op === '<>') {
    const rx = new RegExp(`^${wildSrc(rest)}$`, 'i');
    return (v) => (typeof v === 'string' && rx.test(v)) === (op === '=');
  }
  return (v) => typeof v === 'string' && cmpOk(collator.compare(v, rest));
}
const notRange = (k) => new FErr(E.VALOR, `${k} tiene que ser un rango (ej. A2:A100)`);
// Recorre los rangos (todos del mismo tamaño) y llama a hit(i, j) donde se cumplen todos los criterios.
// Lo que queda fuera de los datos de la planilla está vacío en todos: se cuenta de una vez (blanks).
function condScan(ranges, tests, hit) {
  const H = ranges[0].h; const W = ranges[0].w;
  if (ranges.some((r) => r.h !== H || r.w !== W)) return new FErr(E.VALOR, 'Los rangos tienen que tener el mismo tamaño');
  const eh = Math.max(...ranges.map((r) => r.eh)); const ew = Math.max(...ranges.map((r) => r.ew));
  for (let i = 0; i < eh; i++) {
    for (let j = 0; j < ew; j++) {
      if (tests.every((t, k) => t(ranges[k].at(i, j)))) { const e = hit(i, j); if (e) return e; }
    }
  }
  const blanks = H * W - eh * ew;
  return { blanks: blanks > 0 && tests.every((t) => t(null)) ? blanks : 0 };
}
function condArgs(a, from) { // pares rango; criterio desde la posición from
  const ranges = []; const tests = [];
  for (let k = from; k < a.length; k += 2) {
    if (!isRange(a[k])) return notRange(`El argumento ${k + 1}`);
    const t = criterion(scalar(a[k + 1]));
    if (isErr(t)) return t;
    ranges.push(a[k]); tests.push(t);
  }
  return { ranges, tests };
}
function sumIf(sumR, ranges, tests) {
  let s = 0; let n = 0;
  const r = condScan(ranges, tests, (i, j) => {
    const v = sumR.at(i, j);
    if (isErr(v)) return v;
    if (typeof v === 'number') { s += v; n++; }
    return null;
  });
  return isErr(r) ? r : { s: Number(s.toPrecision(15)), n };
}
// Búsquedas: igualdad (texto sin mayúsculas, con comodines si wild) y «el más cercano» en datos ordenados
function same(x, v, rx) {
  if (v == null || isErr(v)) return false;
  if (typeof x === 'string') return typeof v === 'string' && (rx ? rx.test(v) : up(v) === up(x));
  return typeof v === typeof x && v === x;
}
const lookRx = (x, wild) => (wild && typeof x === 'string' && hasWild(x) ? new RegExp(`^${wildSrc(x)}$`, 'i') : null);
function findExact(get, n, x, wild, rev = false) {
  const rx = lookRx(x, wild);
  for (let k = 0; k < n; k++) { const i = rev ? n - 1 - k : k; if (same(x, get(i), rx)) return i; }
  return -1;
}
// Ordenado de menor a mayor: el último ≤ x (desc: ordenado de mayor a menor, el último ≥ x), como BUSCARV y COINCIDIR
function findSorted(get, n, x, desc = false) {
  let best = -1;
  for (let i = 0; i < n; i++) {
    const v = get(i);
    if (v == null || isErr(v) || typeRank(v) !== typeRank(x)) continue;
    const d = compare(v, x);
    if (desc ? d >= 0 : d <= 0) best = i; else break;
  }
  return best;
}
// BUSCARX con modo -1 (exacto o el siguiente menor) o 1 (exacto o el siguiente mayor): no hace falta que esté ordenado
function findNearest(get, n, x, mode, rev) {
  const ex = findExact(get, n, x, false, rev);
  if (ex >= 0) return ex;
  let best = -1; let bv;
  for (let k = 0; k < n; k++) {
    const i = rev ? n - 1 - k : k; const v = get(i);
    if (v == null || isErr(v) || typeRank(v) !== typeRank(x)) continue;
    const d = compare(v, x);
    if (mode < 0 ? d < 0 : d > 0) { if (best < 0 || (mode < 0 ? compare(v, bv) > 0 : compare(v, bv) < 0)) { best = i; bv = v; } }
  }
  return best;
}
const notFound = (x) => new FErr(E.ND, `No se encontró «${str(x)}»`);
const vec = (t) => (t.w === 1 ? { n: t.h, get: (i) => t.at(i, 0) } : t.h === 1 ? { n: t.w, get: (i) => t.at(0, i) } : null);
// Fechas: número de serie de Excel con la fecha (y la hora) de este dispositivo
function nowSerial(withTime) {
  const d = new Date();
  return dateSerial(new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), withTime ? d.getHours() : 0, withTime ? d.getMinutes() : 0, withTime ? d.getSeconds() : 0)));
}
const datePart = (a, part) => need(a, 1, 1) || (() => {
  const n = N(a, 0);
  if (isErr(n)) return n;
  if (n < 0) return new FErr(E.NUM, 'La fecha no puede ser negativa');
  const d = serialDate(Math.floor(n));
  return part === 'd' ? d.getUTCDate() : part === 'm' ? d.getUTCMonth() + 1 : d.getUTCFullYear();
})();
const MAXTXT = 32767;
const VOLATILE = /\b(HOY|AHORA|TODAY|NOW)\s*\(/i;

const IMPL = {
  SUMA: (a) => { const n = numbers(a); return isErr(n) ? n : Number(n.reduce((s, x) => s + x, 0).toPrecision(15)); },
  PROMEDIO: (a) => { const n = numbers(a); if (isErr(n)) return n; return n.length ? Number((n.reduce((s, x) => s + x, 0) / n.length).toPrecision(15)) : new FErr(E.DIV0, 'No hay números para promediar'); },
  MIN: (a) => { const n = numbers(a); return isErr(n) ? n : n.length ? Math.min(...n) : 0; },
  MAX: (a) => { const n = numbers(a); return isErr(n) ? n : n.length ? Math.max(...n) : 0; },
  CONTAR: (a) => { let k = 0; eachVal(a, (v, inR) => { if (inR ? typeof v === 'number' : v != null && !isErr(v) && !isErr(num(v))) k++; return null; }); return k; },
  CONTARA: (a) => { let k = 0; eachVal(a, (v) => { if (v !== undefined && v !== null) k++; return null; }); return k; },
  REDONDEAR: (a) => need(a, 2, 2) || (() => { const n = N(a, 0); const d = N(a, 1); return firstErr(n, d) || round(n, Math.trunc(d)); })(),
  ENTERO: (a) => need(a, 1, 1) || (() => { const n = N(a, 0); return isErr(n) ? n : Math.floor(n); })(),
  ABS: (a) => need(a, 1, 1) || (() => { const n = N(a, 0); return isErr(n) ? n : Math.abs(n); })(),
  Y: (a) => { let all = true; let any = false; const e = eachVal(a, (v, inR) => { if (isErr(v)) return v; if (inR && typeof v === 'string') return null; if (v === undefined) return null; const b = bool(v); if (isErr(b)) return b; any = true; if (!b) all = false; return null; }); return e || (any ? all : new FErr(E.VALOR, 'Sin valores lógicos')); },
  O: (a) => { let some = false; let any = false; const e = eachVal(a, (v, inR) => { if (isErr(v)) return v; if (inR && typeof v === 'string') return null; if (v === undefined) return null; const b = bool(v); if (isErr(b)) return b; any = true; if (b) some = true; return null; }); return e || (any ? some : new FErr(E.VALOR, 'Sin valores lógicos')); },
  NO: (a) => need(a, 1, 1) || (() => { const b = bool(scalar(a[0])); return isErr(b) ? b : !b; })(),
  LARGO: (a) => need(a, 1, 1) || (() => { const s = S(a, 0); return isErr(s) ? s : s.length; })(),
  CONCATENAR: (a) => { let out = ''; const e = eachVal(a, (v) => { if (isErr(v)) return v; out += str(v); return null; }); return e || out; },
  IZQUIERDA: (a) => need(a, 1, 2) || (() => { const s = S(a, 0); const n = N(a, 1, 1); return firstErr(s, n) || (n < 0 ? new FErr(E.VALOR, 'La cantidad no puede ser negativa') : s.slice(0, Math.trunc(n))); })(),
  DERECHA: (a) => need(a, 1, 2) || (() => { const s = S(a, 0); const n = N(a, 1, 1); if (firstErr(s, n)) return firstErr(s, n); if (n < 0) return new FErr(E.VALOR, 'La cantidad no puede ser negativa'); const k = Math.trunc(n); return k === 0 ? '' : s.slice(-k); })(),
  EXTRAE: (a) => need(a, 3, 3) || (() => { const s = S(a, 0); const p = N(a, 1); const n = N(a, 2); if (firstErr(s, p, n)) return firstErr(s, p, n); if (p < 1 || n < 0) return new FErr(E.VALOR, 'Posición desde 1 y cantidad no negativa'); return s.substr(Math.trunc(p) - 1, Math.trunc(n)); })(),
  MAYUSC: (a) => need(a, 1, 1) || (() => { const s = S(a, 0); return isErr(s) ? s : s.toLocaleUpperCase('es'); })(),
  MINUSC: (a) => need(a, 1, 1) || (() => { const s = S(a, 0); return isErr(s) ? s : s.toLocaleLowerCase('es'); })(),
  NOMPROPIO: (a) => need(a, 1, 1) || (() => { const s = S(a, 0); return isErr(s) ? s : s.toLocaleLowerCase('es').replace(/(^|[^\p{L}])(\p{L})/gu, (m, b, l) => b + l.toLocaleUpperCase('es')); })(),
  ESPACIOS: (a) => need(a, 1, 1) || (() => { const s = S(a, 0); return isErr(s) ? s : s.replace(/ {2,}/g, ' ').replace(/^ +| +$/g, ''); })(),
  SUSTITUIR: (a) => need(a, 3, 4) || (() => {
    const s = S(a, 0); const o = S(a, 1); const nw = S(a, 2); const k = a[3] === undefined ? null : N(a, 3);
    if (firstErr(s, o, nw, k)) return firstErr(s, o, nw, k);
    if (!o) return s;
    if (k == null) return s.split(o).join(nw);
    if (k < 1) return new FErr(E.VALOR, 'La aparición va desde 1');
    let at = -1; for (let i = 0; i < Math.trunc(k); i++) { at = s.indexOf(o, at + 1); if (at < 0) return s; }
    return s.slice(0, at) + nw + s.slice(at + o.length);
  })(),
  ENCONTRAR: (a) => need(a, 2, 3) || (() => {
    const f = S(a, 0); const s = S(a, 1); const st = N(a, 2, 1);
    if (firstErr(f, s, st)) return firstErr(f, s, st);
    if (st < 1 || st > s.length + 1) return new FErr(E.VALOR, 'La posición de inicio está fuera del texto');
    const i = s.indexOf(f, Math.trunc(st) - 1);
    return i < 0 ? new FErr(E.VALOR, `No se encontró «${f}»`) : i + 1;
  })(),
  HALLAR: (a) => need(a, 2, 3) || (() => {
    const f = S(a, 0); const s = S(a, 1); const st = N(a, 2, 1);
    if (firstErr(f, s, st)) return firstErr(f, s, st);
    if (st < 1 || st > s.length + 1) return new FErr(E.VALOR, 'La posición de inicio está fuera del texto');
    const rx = new RegExp(wildSrc(f), 'gi'); rx.lastIndex = Math.trunc(st) - 1;
    const m = rx.exec(s);
    return m ? m.index + 1 : new FErr(E.VALOR, `No se encontró «${f}»`);
  })(),
  REPETIR: (a) => need(a, 2, 2) || (() => {
    const s = S(a, 0); const n = N(a, 1);
    if (firstErr(s, n)) return firstErr(s, n);
    if (n < 0 || s.length * Math.trunc(n) > 32767) return new FErr(E.VALOR, 'Veces negativas o texto demasiado largo');
    return s.repeat(Math.trunc(n));
  })(),
  TEXTO: (a) => need(a, 2, 2) || (() => {
    const v = scalar(a[0]); const f = S(a, 1);
    if (firstErr(v, f)) return firstErr(v, f);
    const n = num(v);
    if (isErr(n)) return str(v); // un texto queda como está (como Excel)
    return formatNumber(n, fromSpanishFmt(f));
  })(),
  VALOR: (a) => need(a, 1, 1) || (() => {
    const v = scalar(a[0]);
    if (isErr(v)) return v;
    if (typeof v === 'number') return v;
    let s = str(v).trim().replace(/^\$\s*/, '').replace(/\s+/g, '');
    if (/^-?\d{1,3}(\.\d{3})+(,\d+)?%?$/.test(s)) s = s.replace(/\./g, ''); // «1.234,5»
    const n = num(s);
    return isErr(n) ? new FErr(E.VALOR, `«${str(v)}» no es un número`) : n;
  })(),  // ---------- Condicionales (v0.0.22) ----------
  'SUMAR.SI': (a) => need(a, 2, 3) || (() => {
    if (!isRange(a[0])) return notRange('El rango');
    const t = criterion(scalar(a[1]));
    if (isErr(t)) return t;
    const sr = a.length > 2 && a[2] !== undefined ? a[2] : a[0];
    if (!isRange(sr)) return notRange('El rango a sumar');
    const r = sumIf(sr, [a[0]], [t]);
    return isErr(r) ? r : r.s;
  })(),
  'CONTAR.SI': (a) => need(a, 2, 2) || (() => {
    if (!isRange(a[0])) return notRange('El rango');
    const t = criterion(scalar(a[1]));
    if (isErr(t)) return t;
    let k = 0;
    const r = condScan([a[0]], [t], () => { k++; return null; });
    return isErr(r) ? r : k + r.blanks;
  })(),
  'PROMEDIO.SI': (a) => need(a, 2, 3) || (() => {
    if (!isRange(a[0])) return notRange('El rango');
    const t = criterion(scalar(a[1]));
    if (isErr(t)) return t;
    const sr = a.length > 2 && a[2] !== undefined ? a[2] : a[0];
    if (!isRange(sr)) return notRange('El rango a promediar');
    const r = sumIf(sr, [a[0]], [t]);
    if (isErr(r)) return r;
    return r.n ? Number((r.s / r.n).toPrecision(15)) : new FErr(E.DIV0, 'Ningún número cumple el criterio');
  })(),
  'SUMAR.SI.CONJUNTO': (a) => {
    if (a.length < 3 || a.length % 2 === 0) return new FErr(E.VALOR, 'Va el rango a sumar y después pares rango; criterio');
    if (!isRange(a[0])) return notRange('El rango a sumar');
    const p = condArgs(a, 1);
    if (isErr(p)) return p;
    const r = sumIf(a[0], [a[0], ...p.ranges], [() => true, ...p.tests]);
    return isErr(r) ? r : r.s;
  },
  'CONTAR.SI.CONJUNTO': (a) => {
    if (a.length < 2 || a.length % 2 === 1) return new FErr(E.VALOR, 'Van pares rango; criterio');
    const p = condArgs(a, 0);
    if (isErr(p)) return p;
    let k = 0;
    const r = condScan(p.ranges, p.tests, () => { k++; return null; });
    return isErr(r) ? r : k + r.blanks;
  },
  // ---------- Búsqueda (v0.0.22) ----------
  BUSCARV: (a) => need(a, 3, 4) || (() => {
    const x = scalar(a[0]);
    if (isErr(x)) return x;
    if (x == null) return new FErr(E.ND, 'La celda con lo buscado está vacía');
    const t = a[1];
    if (!isRange(t)) return notRange('El segundo argumento');
    const k = N(a, 2);
    if (isErr(k)) return k;
    const col = Math.trunc(k);
    if (col < 1) return new FErr(E.VALOR, 'La columna va desde 1');
    if (col > t.w) return new FErr(E.REF, `El rango tiene ${t.w} columna${t.w > 1 ? 's' : ''}`);
    const ord = a.length < 4 ? true : a[3] === undefined ? false : bool(scalar(a[3]));
    if (isErr(ord)) return ord;
    const n = Math.min(t.h, Math.max(t.eh, 1)); const get = (i) => t.at(i, 0);
    const i = ord ? findSorted(get, n, x) : findExact(get, n, x, true);
    if (i < 0) return notFound(x);
    const v = t.at(i, col - 1);
    return v == null ? 0 : v;
  })(),
  BUSCARX: (a) => need(a, 3, 6) || (() => {
    const x = scalar(a[0]);
    if (isErr(x)) return x;
    const L = a[1]; const R = a[2];
    if (!isRange(L)) return notRange('Dónde buscar');
    if (!isRange(R)) return notRange('Qué devolver');
    const V = vec(L);
    if (!V) return new FErr(E.VALOR, 'Dónde buscar tiene que ser una sola fila o una sola columna');
    const vert = L.w === 1 && L.h > 1;
    if (vert ? R.h !== L.h : R.w !== L.w) return new FErr(E.VALOR, 'Dónde buscar y qué devolver tienen que tener el mismo largo');
    const m0 = N(a, 4, 0); const s0 = N(a, 5, 1);
    if (firstErr(m0, s0)) return firstErr(m0, s0);
    const mode = Math.trunc(m0); const sm = Math.trunc(s0);
    if (![0, -1, 1, 2].includes(mode)) return new FErr(E.VALOR, 'El modo va de -1 a 2');
    if (![1, -1, 2, -2].includes(sm)) return new FErr(E.VALOR, 'El orden de búsqueda es 1, -1, 2 o -2');
    const rev = sm < 0;
    const n = Math.min(V.n, Math.max(vert ? L.eh : L.ew, 1));
    const xx = x == null ? '' : x;
    const i = mode === 0 || mode === 2 ? findExact(V.get, n, xx, mode === 2, rev) : findNearest(V.get, n, xx, mode, rev);
    if (i < 0) {
      if (a.length > 3 && a[3] !== undefined) { const alt = scalar(a[3]); return alt == null ? 0 : alt; }
      return notFound(xx);
    }
    if (vert ? R.w === 1 : R.h === 1) { const v = vert ? R.at(i, 0) : R.at(0, i); return v == null ? 0 : v; }
    return vert ? R.sub(i, i, 0, R.w - 1) : R.sub(0, R.h - 1, i, i); // varias columnas: un rango (sirve dentro de SUMA…)
  })(),
  COINCIDIR: (a) => need(a, 2, 3) || (() => {
    const x = scalar(a[0]);
    if (isErr(x)) return x;
    if (x == null) return new FErr(E.ND, 'La celda con lo buscado está vacía');
    if (!isRange(a[1])) return notRange('El segundo argumento');
    const V = vec(a[1]);
    if (!V) return new FErr(E.ND, 'El rango tiene que ser una sola fila o una sola columna');
    const ty = a.length < 3 ? 1 : a[2] === undefined ? 0 : N(a, 2);
    if (isErr(ty)) return ty;
    const n = Math.min(V.n, Math.max(a[1].w === 1 ? a[1].eh : a[1].ew, 1));
    const i = ty === 0 ? findExact(V.get, n, x, true) : findSorted(V.get, n, x, ty < 0);
    return i < 0 ? notFound(x) : i + 1;
  })(),
  INDICE: (a) => need(a, 2, 3) || (() => {
    const t = a[0];
    const fr = N(a, 1); const fc = a.length > 2 ? N(a, 2) : null;
    if (firstErr(fr, fc)) return firstErr(fr, fc);
    if (!isRange(t)) return (fr <= 1 && (fc == null || fc <= 1)) ? (t == null ? 0 : t) : new FErr(E.REF, 'Fuera del valor');
    let r = Math.trunc(fr); let c = fc == null ? null : Math.trunc(fc);
    if (c == null) { if (t.h === 1) { c = r; r = 1; } else c = t.w === 1 ? 1 : 0; }
    if (r < 0 || c < 0) return new FErr(E.VALOR, 'La fila y la columna van desde 1 (0 = entera)');
    if (r > t.h || c > t.w) return new FErr(E.REF, `El rango tiene ${t.h} fila${t.h > 1 ? 's' : ''} y ${t.w} columna${t.w > 1 ? 's' : ''}`);
    if (r > 0 && c > 0) { const v = t.at(r - 1, c - 1); return v == null ? 0 : v; }
    return t.sub(r ? r - 1 : 0, r ? r - 1 : t.h - 1, c ? c - 1 : 0, c ? c - 1 : t.w - 1);
  })(),
  // ---------- Texto (v0.0.22) ----------
  CONCAT: (a) => {
    let out = '';
    const e = eachVal(a, (v) => { if (isErr(v)) return v; out += str(v); return out.length > MAXTXT ? new FErr(E.VALOR, 'El texto queda demasiado largo') : null; });
    return e || out;
  },
  UNIRCADENAS: (a) => {
    if (a.length < 3) return new FErr(E.VALOR, 'Lleva separador; ignorar_vacías; texto1; …');
    const sep = S(a, 0); const ign = bool(scalar(a[1]));
    if (firstErr(sep, ign)) return firstErr(sep, ign);
    const parts = []; let len = 0;
    const add = (v) => {
      if (isErr(v)) return v;
      const s = str(v);
      if (ign && s === '') return null;
      parts.push(s); len += s.length + sep.length;
      return len > MAXTXT ? new FErr(E.VALOR, 'El texto queda demasiado largo') : null;
    };
    for (const x of a.slice(2)) {
      if (isRange(x)) {
        const H = ign ? x.eh : x.h; const W = ign ? x.ew : x.w; // ignorando vacías, lo que está fuera de los datos no suma nada
        for (let i = 0; i < H; i++) for (let j = 0; j < W; j++) { const e = add(x.at(i, j)); if (e) return e; }
      } else { const e = add(x); if (e) return e; }
    }
    return parts.join(sep);
  },
  // ---------- Fechas (v0.0.22): números de serie de Excel (días desde el 30/12/1899) ----------
  HOY: (a) => need(a, 0, 0) || nowSerial(false),
  AHORA: (a) => need(a, 0, 0) || Number(nowSerial(true).toPrecision(15)),
  FECHA: (a) => need(a, 3, 3) || (() => {
    const y = N(a, 0); const m = N(a, 1); const d = N(a, 2);
    if (firstErr(y, m, d)) return firstErr(y, m, d);
    let Y = Math.trunc(y);
    if (Y < 0 || Y > 9999) return new FErr(E.NUM, 'El año va de 0 a 9999');
    if (Y < 1900) Y += 1900; // como Excel: FECHA(26;1;1) = 1/1/1926
    const s = dateSerial(new Date(Date.UTC(Y, Math.trunc(m) - 1, Math.trunc(d))));
    return s < 0 || s > 2958465 ? new FErr(E.NUM, 'Fecha fuera de rango') : s;
  })(),
  DIA: (a) => datePart(a, 'd'),
  MES: (a) => datePart(a, 'm'),
  'AÑO': (a) => datePart(a, 'y'),
};

// Calculadora de una planilla: cells = { "A1": "texto" }. Cada valor se calcula una vez (memo); se arma otra al cambiar algo.
// book(nombre) (v0.0.28, varias hojas): la calculadora de la hoja con ese nombre (sin importar mayúsculas) o null; ver makeBook.
export function makeCalc(cells, book = null) {
  const memo = new Map(); const busy = new Set();
  let ext = null; let keys = null; let warm = false;
  const extent = () => {
    if (!ext) {
      keys = []; let mr = -1; let mc = -1;
      for (const k of Object.keys(cells)) { const p = parseRef(k); if (!p) continue; keys.push(p); if (p.r > mr) mr = p.r; if (p.c > mc) mc = p.c; }
      ext = { mr, mc };
    }
    return ext;
  };
  function range(n) {
    const X = extent();
    const r1 = n.r1; const c1 = n.c1;
    const r2 = Math.min(n.r2, Math.max(X.mr, r1)); const c2 = Math.min(n.c2, Math.max(X.mc, c1));
    const h = n.r2 === Infinity ? Math.max(1, r2 - r1 + 1) : n.r2 - n.r1 + 1; const w = n.c2 === Infinity ? Math.max(1, c2 - c1 + 1) : n.c2 - n.c1 + 1;
    const vals = [];
    const area = (r2 - r1 + 1) * (c2 - c1 + 1);
    if (area <= keys.length * 2 || area <= 2000) {
      for (let r = r1; r <= r2; r++) for (let c = c1; c <= c2; c++) { const v = cell(r, c); if (v !== null) vals.push(v); }
    } else {
      const ps = keys.filter((p) => p.r >= r1 && p.r <= r2 && p.c >= c1 && p.c <= c2).sort((a, b) => a.r - b.r || a.c - b.c);
      for (const p of ps) { const v = cell(p.r, p.c); if (v !== null) vals.push(v); }
    }
    // at(i, j): celda de esa posición del rango (sin límite: más allá de los datos, null); eh/ew: filas y columnas del
    // rango que caen dentro de los datos de la planilla (más allá, todo vacío); sub(): parte del rango (INDICE)
    const eh = Math.max(0, Math.min(h, X.mr - r1 + 1)); const ew = Math.max(0, Math.min(w, X.mc - c1 + 1));
    return {
      rng: true, vals, h, w, eh, ew,
      at: (i, j) => cell(r1 + i, c1 + j),
      sub: (i1, i2, j1, j2) => range({ r1: r1 + i1, r2: r1 + i2, c1: c1 + j1, c2: c1 + j2 }),
      first: h === 1 && w === 1 ? cell(r1, c1) : undefined,
    };
  }
  // Otra hoja (v0.0.28): su celda o su rango, sin «warmUp» (podría pasar por una fórmula de acá que se está calculando)
  // v0.2.5: file = otra planilla; book puede devolver un FErr (por ejemplo, «no está en este dispositivo»)
  const far = (name, fn, file = null) => {
    const k = book && book(name, file);
    if (k instanceof FErr) return k;
    return k ? fn(k) : new FErr(E.REF, file != null ? `No hay una hoja «${name}» en la planilla «${file}»` : `No hay una hoja «${name}»`);
  };
  function ev(n) {
    if (n.sh != null && (n.t === 'ref' || n.t === 'rng')) return far(n.sh, (k) => (n.t === 'ref' ? k._cell(n.r, n.c) : k._range(n)), n.fl);
    switch (n.t) {
      case 'n': case 's': case 'b': return n.v;
      case 'e': return new FErr(n.v);
      case 'x': return n.v;
      case 'empty': return undefined;
      case 'ref': return cell(n.r, n.c);
      case 'rng': return range(n);
      case 'neg': { const x = num(scalar(ev(n.a))); return isErr(x) ? x : -x; }
      case 'pct': { const x = num(scalar(ev(n.a))); return isErr(x) ? x : x / 100; }
      case 'bin': {
        const a = scalar(ev(n.a)); const b = scalar(ev(n.b));
        if (n.op === '&') return firstErr(a, b) || str(a) + str(b);
        if (BIN[n.op] === 1) {
          if (firstErr(a, b)) return firstErr(a, b);
          const d = compare(a, b);
          return { '=': d === 0, '<>': d !== 0, '<': d < 0, '>': d > 0, '<=': d <= 0, '>=': d >= 0 }[n.op];
        }
        const x = num(a); const y = num(b);
        if (firstErr(x, y)) return firstErr(x, y);
        let r;
        if (n.op === '+') r = x + y; else if (n.op === '-') r = x - y; else if (n.op === '*') r = x * y;
        else if (n.op === '/') { if (y === 0) return new FErr(E.DIV0, 'División por cero'); r = x / y; } else r = x ** y;
        if (!Number.isFinite(r)) return new FErr(E.NUM, 'Número fuera de rango');
        return Number(r.toPrecision(15));
      }
      case 'fn': {
        const name = n.f.es;
        if (name === 'SI') {
          if (n.args.length < 2 || n.args.length > 3) return new FErr(E.VALOR, 'SI lleva 2 o 3 argumentos: condición; si_verdadero; [si_falso]');
          const c = bool(scalar(ev(n.args[0])));
          if (isErr(c)) return c;
          const pick = c ? n.args[1] : n.args[2];
          if (!pick) return false;
          const v = ev(pick);
          return v === undefined ? 0 : v;
        }
        if (name === 'SI.ERROR') {
          if (n.args.length !== 2) return new FErr(E.VALOR, 'SI.ERROR lleva 2 argumentos: valor; si_error');
          const v = scalar(ev(n.args[0]));
          if (!isErr(v)) return v === undefined ? 0 : v;
          const alt = ev(n.args[1]);
          return alt === undefined ? 0 : alt;
        }
        // En las condicionales y las búsquedas, una celda sola (A1) cuenta como rango de 1 × 1 (como en Excel)
        const one = (x) => ({ r1: x.r, r2: x.r, c1: x.c, c2: x.c });
        const args = n.f.rg ? n.args.map((x) => (x.t !== 'ref' ? ev(x) : x.sh != null ? far(x.sh, (k) => k._range(one(x)), x.fl) : range(one(x)))) : n.args.map(ev);
        return IMPL[name](args);
      }
      default: return new FErr(E.ERROR, 'La fórmula está mal escrita');
    }
  }
  function compute(k, raw) {
    if (busy.has(k)) return new FErr(E.CIRC, 'Referencia circular: la fórmula usa su propio resultado');
    busy.add(k);
    let v;
    try {
      v = scalar(ev(parseFormula(raw)));
      if (v === undefined) v = 0;
      if (typeof v === 'number' && !Number.isFinite(v)) v = new FErr(E.NUM, 'Número fuera de rango');
    } catch (e) {
      v = e instanceof FErr ? e : new FErr(E.ERROR, e instanceof RangeError ? 'Demasiadas fórmulas encadenadas' : 'No se pudo calcular');
    }
    busy.delete(k);
    // Si es parte de un ciclo, todas las del ciclo quedan con el error (no se guarda un resultado a medias)
    memo.set(k, v);
    return v;
  }
  // Primero todas las fórmulas en orden (fila por fila): así una cadena larga hacia abajo no se calcula de golpe
  function warmUp() {
    warm = true;
    extent();
    const fs = keys.filter((p) => isFormula(cells[ref(p.r, p.c)])).sort((a, b) => a.r - b.r || a.c - b.c);
    for (const p of fs) { const k = ref(p.r, p.c); if (!memo.has(k)) compute(k, cells[k]); }
  }
  function cell(r, c) {
    const k = ref(r, c);
    if (memo.has(k)) return memo.get(k);
    const raw = cells[k];
    if (raw == null || raw === '') return null;
    if (!isFormula(raw)) { const v = literal(raw); memo.set(k, v); return v; }
    return compute(k, raw);
  }
  return {
    cells,
    _cell: cell, _range: range, // para las fórmulas de otras hojas (makeBook)
    // Valor de la celda "A1": número, texto, VERDADERO/FALSO, FErr o null (vacía)
    get(k) { if (!warm) warmUp(); const p = parseRef(k); return p ? cell(p.r, p.c) : null; },
    // Cálculo de una expresión suelta (v0.1.2: lo elegido dentro de una fórmula en la barra), sin guardarlo. Un rango
    // solo (A1:A3) devuelve { rng, vals (hasta 50), n } en vez de un valor; mal escrita: FErr con «mal escrita».
    evalText(raw) {
      if (!warm) warmUp();
      const KEY = '\u0000sel';
      busy.add(KEY);
      try {
        const x = ev(parseFormula(raw));
        if (x && x.rng) return { rng: true, vals: x.vals.slice(0, 50), n: x.vals.length };
        const v = scalar(x);
        if (typeof v === 'number' && !Number.isFinite(v)) return new FErr(E.NUM, 'Número fuera de rango');
        return v === undefined ? 0 : v;
      } catch (e) {
        return e instanceof FErr ? e : new FErr(E.ERROR, 'No se pudo calcular');
      } finally { busy.delete(KEY); }
    },
    hasFormulas() { extent(); return keys.some((p) => isFormula(cells[ref(p.r, p.c)])); },
    // Tiene HOY() o AHORA(): el resultado cambia con el tiempo (se recalcula al volver a la app)
    hasVolatile() { extent(); return keys.some((p) => { const v = cells[ref(p.r, p.c)]; return isFormula(v) && VOLATILE.test(v); }); },
  };
}

// Libro (v0.0.28): una calculadora por hoja, que se ven entre sí por el nombre. list = [{ id, n, cells }] (hojas.js:
// hojasData). La de cada hoja se arma al pedirla. Devuelve { calc(id), byName(nombre) }.
// ext(planilla, hoja) (v0.2.5): la calculadora de una hoja de otra planilla, null o un FErr (ver main.js: xfExt).
export function makeBook(list, ext = null) {
  const made = new Map();
  const low = new Map(list.map((h) => [String(h.n).toLowerCase(), h]));
  const byName = (name, file = null) => {
    if (file != null) return ext ? ext(file, name) : new FErr(E.REF, `No se puede leer la planilla «${file}» desde acá`);
    const h = low.get(String(name).toLowerCase()); return h ? calcOf(h) : null;
  };
  function calcOf(h) { let k = made.get(h.id); if (!k) { k = makeCalc(h.cells || {}, byName); made.set(h.id, k); } return k; }
  return { calc: (id) => { const h = list.find((x) => x.id === id); return h ? calcOf(h) : null; }, byName };
}

// Formato automático de fecha (como Excel al escribir =HOY()): si la fórmula es HOY(), AHORA() o FECHA(…), sola o
// sumándole o restándole días (=HOY()+30), o una celda con fecha más días (=D2+30, con look). Una resta de dos fechas
// da días: sin formato. Solo si la celda no tiene un formato propio.
const DATE_NF = { HOY: 'dd/mm/yyyy', FECHA: 'dd/mm/yyyy', AHORA: 'dd/mm/yyyy hh:mm' };
function nfOf(n, look, d) {
  if (n.t === 'fn') return DATE_NF[n.f.es] || null;
  if (n.t === 'ref') return look && d < 8 && n.sh == null ? look(n.r, n.c, d + 1) : null;
  if (n.t === 'bin' && (n.op === '+' || n.op === '-')) {
    const x = nfOf(n.a, look, d); const y = nfOf(n.b, look, d);
    if (n.op === '-') return x && !y ? x : null;
    return x && y ? null : x || y;
  }
  return null;
}
export const autoNf = (raw, look = null, d = 0) => (isFormula(raw) ? nfOf(parseFormula(raw), look, d) : null);
// look para autoNf: formato de fecha de la celda (propio, de su fórmula o de la fecha escrita «dd/mm/aaaa»), o null
export function dateLook(cells, styles) {
  const look = (r, c, d) => {
    const k = ref(r, c); const nf = styles && styles[k] && styles[k].nf;
    if (nf) return isDateNf(nf) ? nf : null;
    const raw = cells[k];
    if (!raw) return null;
    if (isFormula(raw)) return autoNf(raw, look, d);
    const t = toDate(raw);
    return t ? t.nf : null;
  };
  return look;
}

// Resultado como texto «lógico» (el que usan el Reporte, la Ficha y el CSV): número con punto, sin formato
export function valueText(v) {
  if (v == null) return '';
  if (isErr(v)) return v.code;
  if (typeof v === 'number') return String(Number(v.toPrecision(15)));
  if (typeof v === 'boolean') return v ? 'VERDADERO' : 'FALSO';
  return String(v);
}
// Resultado para mostrar en la celda (con el formato nf si tiene)
export function displayValue(v, nf) {
  if (v == null) return '';
  if (isErr(v)) return v.code;
  if (typeof v === 'number') return nf ? formatNumber(v, nf) : fmtGeneral(v);
  if (typeof v === 'boolean') return v ? 'VERDADERO' : 'FALSO';
  return String(v);
}
// Resultado para el .xlsx (ExcelJS): número, texto, booleano o { error }
export function exportResult(v) {
  if (v == null) return undefined;
  if (isErr(v)) return ERR_EN[v.code] ? { error: ERR_EN[v.code] } : undefined;
  return v;
}

/* ---------- Reescribir la fórmula (traducir y mover referencias) ---------- */
// Vuelve a armar el texto desde los tokens, cambiando solo lo necesario (respeta los espacios y lo escrito)
function rebuild(tokens, map) { return tokens.map((t) => map(t) ?? t.text).join(''); }
const refText = (r, c, ra, ca) => `${ca ? '$' : ''}${colName(c)}${ra ? '$' : ''}${r + 1}`;

// Nombre de hoja para una fórmula (v0.0.28): sin comillas solo si es una palabra simple que no parece una celda ni
// VERDADERO/FALSO (en inglés, para el .xlsx, además solo letras sin acento); si no, entre comillas simples ('' adentro).
export function quoteSheet(name, lang = 'es') {
  const n = String(name);
  const plain = lang === 'en' ? /^[A-Za-z_][A-Za-z0-9_.]*$/ : /^[A-Za-z_À-ſ][A-Za-z0-9_.À-ſ]*$/;
  const odd = REF_RE.test(n) || /^(VERDADERO|FALSO|TRUE|FALSE)$/i.test(n) || /^[RC]\d*$|^R\d*C\d*$/i.test(n);
  return plain.test(n) && !odd ? `${n}!` : `'${n.replace(/'/g, "''")}'!`;
}
// Otra planilla (v0.2.5): '[Planilla]Hoja'!, siempre entre comillas simples ('' adentro)
export const quoteFileSheet = (file, name) => `'${`[${String(file).replace(/[[\]]/g, '')}]${String(name)}`.replace(/'/g, "''")}'!`;
const sameSheet = (a, b) => a != null && b != null && String(a).toLowerCase() === String(b).toLowerCase();

// Castellano ↔ inglés. to = 'en': para el .xlsx (sin «=»); to = 'es': desde el .xlsx (con «=»).
// Devuelve null si no se puede (función que no está, otra hoja que no viaja, mal escrita): ahí queda el valor.
// sheets (v0.0.28): las hojas que van en el mismo libro (Set de nombres en minúsculas, o Map nombre en minúsculas →
// nombre del otro lado); las referencias a otra hoja solo se traducen si su hoja está ahí.
// opts (v0.0.32, Google Sheets): gs = sin «_xlfn.»; semi = la hoja de Google usa «;» y coma decimal (es_AR, de…):
// así se escribe (to = 'en') y así se lee (to = 'es').
export function translateFormula(text, to, sheets = null, opts = {}) {
  const from = to === 'en' ? 'es' : (opts.semi ? 'es' : 'en');
  let tokens;
  try { tokens = tokenize(to === 'en' ? text.slice(1) : text.replace(/^=/, ''), from); parseTokens(tokens); } catch { return null; }
  let ok = true;
  const out = rebuild(tokens, (t) => {
    if (t.type === 'fn') { const f = lookupFn(t.text); if (!f) { ok = false; return null; } return to === 'en' ? (f.x && !opts.gs ? `_xlfn.${f.en}` : f.en) : f.es; }
    if (t.type === 'sheet') { // sheets: Set (mismo nombre) o Map (nombre en minúsculas → nombre en el otro lado)
      const low = String(t.n).toLowerCase();
      if (!sheets || !sheets.has(low)) { ok = false; return null; }
      return quoteSheet(sheets instanceof Map ? sheets.get(low) : t.n, to);
    }
    if (t.type === 'name') { ok = false; return null; }
    if (t.type === 'sep') return to === 'en' ? (opts.semi ? ';' : ',') : ';';
    if (t.type === 'num') return to === 'en' && !opts.semi ? t.text.replace(',', '.') : t.text.replace('.', ',');
    if (t.type === 'bool') return to === 'en' ? (t.v ? 'TRUE' : 'FALSE') : (t.v ? 'VERDADERO' : 'FALSO');
    if (t.type === 'err') return to === 'en' ? (ERR_EN[t.v] || t.text) : t.v;
    return null;
  });
  if (!ok) return null;
  return to === 'en' ? out : `=${out}`;
}
// Google Sheets (v0.0.32): nombres en inglés (sin «_xlfn.») y separadores según la configuración regional de la hoja
export const toGoogle = (text, semi) => translateFormula(text, 'en', null, { gs: true, semi });
export const fromGoogle = (text, semi) => translateFormula(text, 'es', null, { gs: true, semi });

// Mueve las referencias de una fórmula. fn({ r, c }) → { r, c } nuevo o null (= #¡REF!). Las absolutas ($)
// se mueven igual al insertar/borrar (como Excel); al copiar se usa offsetRefs, que respeta los $.
// scope(hoja) (v0.0.28): qué referencias se tocan según su hoja (null = sin «Hoja!», la de la misma hoja); las demás
// quedan como están. Una de otra hoja que pasa a #¡REF! pierde también el «Hoja!» (como Excel: queda #¡REF!).
const LOCAL_ONLY = (sh) => sh == null;
function mapRefs(raw, onRef, onRange, scope = LOCAL_ONLY) {
  let tokens;
  try { tokens = tokenize(raw.slice(1), 'es'); } catch { return raw; }
  const out = [];
  const tk = tokens;
  let sh = null; // hoja de la referencia que sigue (token «sheet» recién pasado)
  const refOut = (txt) => { if (txt === E.REF && sh != null) out.pop(); out.push(txt); sh = null; };
  for (let i = 0; i < tk.length; i++) {
    const t = tk[i];
    if (t.type === 'sheet') { out.push(t.text); sh = t.n; continue; }
    const isRef = t.type === 'ref' || t.type === 'rows' || t.type === 'cols';
    if (isRef && !scope(sh)) { // no se toca: tal cual (también el rango entero)
      if (t.type === 'ref' && tk[i + 1] && tk[i + 1].type === 'op' && tk[i + 1].text === ':' && tk[i + 2] && tk[i + 2].type === 'ref') { out.push(t.text, ':', tk[i + 2].text); i += 2; } else out.push(t.text);
      sh = null; continue;
    }
    // Rango A1:B5 (ref : ref)
    if (t.type === 'ref' && tk[i + 1] && tk[i + 1].type === 'op' && tk[i + 1].text === ':' && tk[i + 2] && tk[i + 2].type === 'ref') {
      const a = t; const b = tk[i + 2];
      const res = onRange({ r1: a.r, c1: a.c, r2: b.r, c2: b.c }, a, b);
      refOut(res == null ? E.REF : `${refText(res.r1, res.c1, a.ra, a.ca)}:${refText(res.r2, res.c2, b.ra, b.ca)}`);
      i += 2; continue;
    }
    if (t.type === 'ref') { const res = onRef(t); refOut(res == null ? E.REF : refText(res.r, res.c, t.ra, t.ca)); continue; }
    if (t.type === 'rows' || t.type === 'cols') {
      const isR = t.type === 'rows';
      const res = onRange(isR ? { r1: t.a.r, r2: t.b.r, c1: null, c2: null } : { c1: t.a.c, c2: t.b.c, r1: null, r2: null }, null, null);
      if (res == null) { refOut(E.REF); continue; }
      refOut(isR ? `${t.a.ra ? '$' : ''}${res.r1 + 1}:${t.b.ra ? '$' : ''}${res.r2 + 1}` : `${t.a.ca ? '$' : ''}${colName(res.c1)}:${t.b.ca ? '$' : ''}${colName(res.c2)}`);
      continue;
    }
    out.push(t.text);
  }
  return `=${out.join('')}`;
}
// Para insertar/borrar y mover en la hoja «name» (v0.0.28): en sus propias fórmulas, las referencias sin hoja y las
// que dicen su nombre; en las fórmulas de las otras hojas (other = true), solo las que dicen su nombre
export const scopeFor = (name, other = false) => (other ? (sh) => sameSheet(sh, name) : (sh) => sh == null || sameSheet(sh, name));
// Insertar (delta +1) o borrar (delta -1) la fila/columna «at» del eje 'r' o 'c'
export function shiftRefs(raw, axis, at, delta, scope = LOCAL_ONLY) {
  const mv1 = (x) => (delta < 0 && x === at ? null : (delta > 0 ? x >= at : x > at) ? x + delta : x);
  const mvRange = (a, b) => {
    if (delta > 0) return [a >= at ? a + 1 : a, b >= at ? b + 1 : b];
    if (a === at && b === at) return null;
    return [a > at ? a - 1 : a, b >= at ? b - 1 : b];
  };
  return mapRefs(raw, (t) => {
    if (axis === 'r') { const r = mv1(t.r); return r == null ? null : { r, c: t.c }; }
    const c = mv1(t.c); return c == null ? null : { r: t.r, c };
  }, (R) => {
    const k1 = axis === 'r' ? 'r1' : 'c1'; const k2 = axis === 'r' ? 'r2' : 'c2';
    if (R[k1] == null) return R; // columnas enteras al mover filas (o al revés)
    const lo = Math.min(R[k1], R[k2]); const hi = Math.max(R[k1], R[k2]);
    const m = mvRange(lo, hi);
    if (!m) return null;
    return { ...R, [k1]: m[0], [k2]: m[1] };
  }, scope);
}
// Copiar y pegar: las referencias relativas se corren dr filas y dc columnas (las de $ quedan; también las de otra
// hoja, como Excel)
export function offsetRefs(raw, dr, dc) {
  if (!dr && !dc) return raw;
  const mv = (t, r, c) => {
    const nr = t.ra ? r : r + dr; const nc = t.ca ? c : c + dc;
    return nr < 0 || nc < 0 ? null : { r: nr, c: nc };
  };
  return mapRefs(raw, (t) => mv(t, t.r, t.c), (R, a, b) => {
    if (!a) { // filas o columnas enteras
      if (R.r1 != null) { const x = R.r1 + dr; const y = R.r2 + dr; return x < 0 ? null : { ...R, r1: x, r2: y }; }
      const x = R.c1 + dc; const y = R.c2 + dc; return x < 0 ? null : { ...R, c1: x, c2: y };
    }
    const p = mv(a, R.r1, R.c1); const q = mv(b, R.r2, R.c2);
    return p && q ? { r1: p.r, c1: p.c, r2: q.r, c2: q.c } : null;
  }, () => true);
}
// Pegado especial «Transponer» (v0.0.34): la fórmula de la celda «from» va a «to» con filas y columnas cambiadas. Una
// referencia relativa (A1) se cambia igual que las celdas (lo que estaba una fila arriba queda una columna a la izquierda),
// como Excel; con «$» en la fila o en la columna, esa parte queda fija y la otra se corre como al copiar.
export function transposeRefs(raw, from, to) {
  const dr = to.r - from.r; const dc = to.c - from.c;
  const mv = (t, r, c) => {
    let nr; let nc;
    if (!t.ra && !t.ca) { nr = to.r + (c - from.c); nc = to.c + (r - from.r); } else { nr = t.ra ? r : r + dr; nc = t.ca ? c : c + dc; }
    return nr < 0 || nc < 0 ? null : { r: nr, c: nc };
  };
  return mapRefs(raw, (t) => mv(t, t.r, t.c), (R, a, b) => {
    if (!a) {
      if (R.r1 != null) { const x = R.r1 + dr; const y = R.r2 + dr; return x < 0 ? null : { ...R, r1: x, r2: y }; }
      const x = R.c1 + dc; const y = R.c2 + dc; return x < 0 ? null : { ...R, c1: x, c2: y };
    }
    const p = mv(a, R.r1, R.c1); const q = mv(b, R.r2, R.c2);
    return p && q ? { r1: Math.min(p.r, q.r), c1: Math.min(p.c, q.c), r2: Math.max(p.r, q.r), c2: Math.max(p.c, q.c) } : null;
  }, () => true);
}
// Cortar y pegar (mover) un rango, como Excel (v0.0.23): src = { r1, c1, r2, c2 } que se movió dr filas y dc columnas.
// Una referencia a una celda de src pasa al lugar nuevo; un rango entero dentro de src, también. Una referencia a una
// celda que quedó tapada por lo pegado (en el destino, fuera de src) pasa a #¡REF!. Lo demás queda igual (también las
// columnas o filas enteras). Sirve para las fórmulas de toda la planilla, las movidas incluidas.
export function moveRefs(raw, src, dr, dc, scope = LOCAL_ONLY) {
  if (!dr && !dc) return raw;
  const inS = (r, c) => r >= src.r1 && r <= src.r2 && c >= src.c1 && c <= src.c2;
  const inD = (r, c) => r >= src.r1 + dr && r <= src.r2 + dr && c >= src.c1 + dc && c <= src.c2 + dc;
  let changed = false;
  const out = mapRefs(raw, (t) => {
    if (inS(t.r, t.c)) { changed = true; return { r: t.r + dr, c: t.c + dc }; }
    if (inD(t.r, t.c)) { changed = true; return null; }
    return { r: t.r, c: t.c };
  }, (R, a) => {
    if (!a) return R;
    const lo = { r: Math.min(R.r1, R.r2), c: Math.min(R.c1, R.c2) }; const hi = { r: Math.max(R.r1, R.r2), c: Math.max(R.c1, R.c2) };
    if (inS(lo.r, lo.c) && inS(hi.r, hi.c)) { changed = true; return { r1: R.r1 + dr, c1: R.c1 + dc, r2: R.r2 + dr, c2: R.c2 + dc }; }
    return R;
  }, scope);
  return changed ? out : raw;
}

// Renombrar una hoja (v0.0.28): «Vieja!» pasa a «Nueva!» (con comillas si hacen falta); sin cambios devuelve raw
export function renameSheetRefs(raw, from, to) {
  let tokens;
  try { tokens = tokenize(raw.slice(1), 'es'); } catch { return raw; }
  let changed = false;
  const out = rebuild(tokens, (t) => { if (t.type === 'sheet' && sameSheet(t.n, from)) { changed = true; return quoteSheet(to); } return null; });
  return changed ? `=${out}` : raw;
}
// Otra planilla con otro nombre (v0.2.6): fn(planilla, hoja) → { f, sn } nuevos o null (queda igual); sin cambios devuelve raw
export function relinkFileRefs(raw, fn) {
  if (!isFormula(raw) || raw.indexOf('[') < 0) return raw;
  let tokens;
  try { tokens = tokenize(raw.slice(1), 'es'); } catch { return raw; }
  let changed = false;
  const out = rebuild(tokens, (t) => {
    if (t.type !== 'sheet' || t.f == null) return null;
    const x = fn(t.f, t.sn);
    if (!x || (x.f === t.f && x.sn === t.sn)) return null;
    changed = true; return quoteFileSheet(x.f, x.sn);
  });
  return changed ? `=${out}` : raw;
}
// Borrar una hoja (v0.0.28): lo que apuntaba a ella pasa a #¡REF! (como Excel); sin cambios devuelve raw
export function dropSheetRefs(raw, name) {
  let hit = false;
  const out = mapRefs(raw, () => { hit = true; return null; }, () => { hit = true; return null; }, (sh) => sameSheet(sh, name));
  return hit ? out : raw;
}
// ¿La fórmula usa otra hoja? (para avisos)
export function usesSheets(raw) {
  if (!isFormula(raw) || !/!/.test(raw)) return false;
  try { return tokenize(raw.slice(1), 'es').some((t) => t.type === 'sheet'); } catch { return false; }
}

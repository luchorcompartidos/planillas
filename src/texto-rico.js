// Formato en una parte del texto de una celda (v0.2.1, etapa 3 de las mejoras del 2026-12-08)
// Se guarda en el formato de la celda: styles[k].rt = [[desde, hasta, { b, i, u, s, fc }], …], tramos ordenados que no se
// pisan, sobre el texto escrito (no en fórmulas ni números). Cada clave del tramo pisa la de la celda entera: b/i/u/s
// valen 1 (sí) o 0 (no: por ejemplo, una palabra sin negrita en una celda en negrita); fc = color «#RRGGBB».
// Funciones puras (sin DOM): se prueban con Node (pruebas/formulas/texto-rico.mjs).
export const RT_KEYS = ['b', 'i', 'u', 's', 'fc'];

const same = (x, y) => RT_KEYS.every((k) => (x ? x[k] : undefined) === (y ? y[k] : undefined));
const empty = (x) => !x || RT_KEYS.every((k) => x[k] === undefined);

// Tramos → formato de cada letra (null = sin formato propio)
export function runsToChars(rt, n) {
  const out = new Array(n).fill(null);
  for (const run of Array.isArray(rt) ? rt : []) {
    if (!Array.isArray(run)) continue;
    const a = Math.max(0, run[0] | 0); const z = Math.min(n, run[1] | 0); const f = run[2] || {};
    const clean = {};
    for (const k of RT_KEYS) if (f[k] !== undefined && f[k] !== null) clean[k] = f[k];
    if (empty(clean)) continue;
    for (let i = a; i < z; i++) out[i] = { ...(out[i] || {}), ...clean };
  }
  return out;
}
// Formato de cada letra → tramos (los iguales seguidos, juntos); null si no queda nada
export function charsToRuns(chars) {
  const out = [];
  let i = 0;
  while (i < chars.length) {
    const f = chars[i];
    let j = i + 1;
    while (j < chars.length && same(chars[j], f)) j++;
    if (!empty(f)) {
      const o = {};
      for (const k of RT_KEYS) if (f[k] !== undefined) o[k] = f[k];
      out.push([i, j, o]);
    }
    i = j;
  }
  return out.length ? out : null;
}
// Valor que se ve de una clave en la letra i (el del tramo o, si no tiene, el de la celda)
const eff = (chars, i, k, base) => {
  const f = chars[i];
  if (f && f[k] !== undefined) return f[k];
  return base ? base[k] : undefined;
};
// ¿Todas las letras de [a, z) tienen esa clave prendida (b/i/u/s) o ese color (fc)?
export function allHave(rt, text, a, z, k, base = null, val = 1) {
  const chars = runsToChars(rt, text.length);
  if (z <= a) return false;
  for (let i = a; i < z; i++) {
    const v = eff(chars, i, k, base);
    if (k === 'fc' ? String(v || '').toUpperCase() !== String(val || '').toUpperCase() : !v) return false;
  }
  return true;
}
// Pone (o saca) una clave en [a, z): b/i/u/s con val 1 o 0; fc con un color o null (= el de la celda)
export function setRun(rt, text, a, z, k, val, base = null) {
  const n = text.length;
  const chars = runsToChars(rt, n);
  a = Math.max(0, Math.min(n, a)); z = Math.max(a, Math.min(n, z));
  for (let i = a; i < z; i++) {
    const f = { ...(chars[i] || {}) };
    const baseV = base ? base[k] : undefined;
    if (k === 'fc') {
      if (val == null || String(val).toUpperCase() === String(baseV || '').toUpperCase()) delete f.fc; else f.fc = val;
    } else {
      const want = val ? 1 : 0;
      if (want === (baseV ? 1 : 0)) delete f[k]; else f[k] = want;
    }
    chars[i] = empty(f) ? null : f;
  }
  return charsToRuns(chars);
}
// Saca todo el formato propio de [a, z)
export function clearRuns(rt, text, a, z) {
  const chars = runsToChars(rt, text.length);
  for (let i = Math.max(0, a); i < Math.min(text.length, z); i++) chars[i] = null;
  return charsToRuns(chars);
}
// El texto cambió (se escribió en la celda): los tramos siguen a sus letras. Lo agregado toma el formato de la letra de
// antes (como al escribir en un procesador de textos); lo borrado se va con su formato.
export function shiftRuns(rt, oldT, newT) {
  if (!rt) return null;
  oldT = String(oldT ?? ''); newT = String(newT ?? '');
  if (oldT === newT) return charsToRuns(runsToChars(rt, oldT.length));
  const chars = runsToChars(rt, oldT.length);
  let p = 0;
  const max = Math.min(oldT.length, newT.length);
  while (p < max && oldT[p] === newT[p]) p++;
  let s = 0;
  while (s < max - p && oldT[oldT.length - 1 - s] === newT[newT.length - 1 - s]) s++;
  const add = newT.length - p - s;
  const fill = p > 0 ? chars[p - 1] : chars[oldT.length - s] || null;
  const out = chars.slice(0, p).concat(new Array(Math.max(0, add)).fill(fill), chars.slice(oldT.length - s));
  return charsToRuns(out);
}
// CSS de un tramo (sobre el de la celda, base: subrayado y tachado van juntos en text-decoration)
export function runCss(f, base = null) {
  let s = '';
  if (f.b !== undefined) s += `font-weight:${f.b ? 700 : 400};`;
  if (f.i !== undefined) s += `font-style:${f.i ? 'italic' : 'normal'};`;
  if (f.u !== undefined || f.s !== undefined) {
    const u = f.u !== undefined ? f.u : base && base.u; const st = f.s !== undefined ? f.s : base && base.s;
    const d = [u ? 'underline' : '', st ? 'line-through' : ''].filter(Boolean).join(' ');
    s += `text-decoration:${d || 'none'};`;
  }
  if (f.fc && /^#[0-9a-f]{6}$/i.test(f.fc)) s += `color:${f.fc};`;
  return s;
}
// HTML del texto con sus tramos (esc: la función de la app para escapar)
export function richHtml(text, rt, esc, base = null) {
  const chars = runsToChars(rt, text.length);
  const runs = charsToRuns(chars);
  if (!runs) return esc(text);
  let h = ''; let at = 0;
  for (const [a, z, f] of runs) {
    if (a > at) h += esc(text.slice(at, a));
    h += `<span class="rt" style="${runCss(f, base)}">${esc(text.slice(a, z))}</span>`;
    at = z;
  }
  if (at < text.length) h += esc(text.slice(at));
  return h;
}

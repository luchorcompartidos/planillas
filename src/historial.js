// Deshacer / Rehacer general (Etapa 2c-2, v0.0.19): pila propia de cambios por clave, para cualquier planilla
// (con cuenta o solo en el dispositivo). Cada cambio guarda el valor de antes y el de después de cada clave tocada:
//   c:A1 → texto de la celda, s:A1 → formato (JSON), w:3 → ancho de columna, h:3 → alto de fila,
//   m:rows / m:cols → tamaño de la grilla, m:frz → inmovilizado (JSON), m:tipos → tipos de columna (JSON, v0.0.24),
//   m:merges → celdas combinadas (JSON, v0.0.25), m:cf → formato condicional (JSON, v0.2.3),
//   m:vista → ajustes del Reporte (JSON, solo
//   cuando cambian dentro de una operación grande, por ejemplo insertar una columna).
// Deshacer pone el valor de antes solo si la clave todavía tiene el de después: lo que cambió otra persona u otro
// dispositivo después (llega por la nube) queda como está y se cuenta como «salteado».
// Sin nada del navegador: se prueba en Node (pruebas/deshacer/historial.mjs).

const J = (x) => (x === undefined || x === null ? null : JSON.stringify(x));
const FRZ0 = '{"r":0,"c":0}';
const TIP0 = '{}'; // sin tipos de columna (v0.0.24): sin clave y {} cuentan igual
const MRG0 = '[]'; // sin celdas combinadas (v0.0.25)
const CF0 = '[]'; // sin formato condicional (v0.2.3)

const norm = (v) => (v === undefined || v === null || v === '' ? null : v);
function nonEmpty(o) { const out = {}; for (const k in o || {}) if (norm(o[k]) != null) out[k] = o[k]; return out; }
const countOf = (o) => { let n = 0; for (const k in o) n++; return n; };

// Copia de lo que puede deshacerse (para comparar con el siguiente cambio). Del formato se guarda el texto (JSON) y el
// objeto: main.js nunca cambia un formato en el lugar (setStyleKey arma uno nuevo), así que el mismo objeto = sin
// cambios y no hace falta pasarlo a texto en cada cambio (planillas grandes en las tablets).
export function takeBase(sheet) {
  const s = {}; const sr = {};
  for (const k in sheet.styles || {}) { const st = sheet.styles[k]; if (st) { s[k] = JSON.stringify(st); sr[k] = st; } }
  const c = nonEmpty(sheet.cells); const w = nonEmpty(sheet.colW); const h = nonEmpty(sheet.rowH);
  return {
    c, s, sr, w, h,
    n: { c: countOf(c), s: countOf(s), w: countOf(w), h: countOf(h) },
    m: { rows: sheet.rows, cols: sheet.cols, frz: J(sheet.frz) || FRZ0, tipos: J(sheet.tipos) || TIP0, merges: J(sheet.merges) || MRG0, cf: J(sheet.cf) || CF0, vista: J(sheet.vista) },
  };
}

function curMap(sheet, kind) {
  if (kind === 'c') return sheet.cells || {};
  if (kind === 'w') return sheet.colW || {};
  return sheet.rowH || {};
}

// Valor actual de una clave, en la misma forma que guarda la base (null = no está)
export function current(sheet, kind, k) {
  if (kind === 's') { const st = sheet.styles && sheet.styles[k]; return st ? JSON.stringify(st) : null; }
  if (kind === 'm') {
    if (k === 'rows' || k === 'cols') return sheet[k];
    if (k === 'frz') return J(sheet.frz) || FRZ0;
    if (k === 'tipos') return J(sheet.tipos) || TIP0;
    if (k === 'merges') return J(sheet.merges) || MRG0;
    if (k === 'cf') return J(sheet.cf) || CF0;
    return J(sheet.vista);
  }
  const v = curMap(sheet, kind)[k];
  return v === undefined || v === '' ? null : v;
}

function put(sheet, kind, k, v) {
  if (kind === 'm') {
    if (k === 'rows' || k === 'cols') sheet[k] = v;
    else if (k === 'frz') sheet.frz = JSON.parse(v || FRZ0);
    else if (k === 'tipos') sheet.tipos = JSON.parse(v || TIP0);
    else if (k === 'merges') sheet.merges = JSON.parse(v || MRG0);
    else if (k === 'cf') sheet.cf = JSON.parse(v || CF0);
    else if (v == null) delete sheet.vista; else sheet.vista = JSON.parse(v);
    return;
  }
  if (kind === 's') {
    if (!sheet.styles) sheet.styles = {};
    if (v == null) delete sheet.styles[k]; else sheet.styles[k] = JSON.parse(v);
    return;
  }
  const key = kind === 'c' ? 'cells' : kind === 'w' ? 'colW' : 'rowH';
  if (!sheet[key]) sheet[key] = {};
  if (v == null) delete sheet[key][k]; else sheet[key][k] = v;
}

// Diferencias entre la base y la planilla: [[tipo, clave, antes, después], …]. vista = true: también los ajustes del Reporte.
// Una sola pasada por lo que hay ahora; lo borrado se busca solo si la cantidad de claves no cierra.
export function diff(base, sheet, { vista = false } = {}) {
  const out = [];
  const scan = (kind, now, valueOf) => {
    const old = base[kind]; let seen = 0;
    for (const k in now) {
      const b = valueOf(k);
      if (b == null) continue;
      const a = old[k];
      if (a === undefined) out.push([kind, k, null, b]);
      else { seen++; if (a !== b) out.push([kind, k, a, b]); }
    }
    if (seen !== base.n[kind]) for (const k in old) if (valueOf(k) == null) out.push([kind, k, old[k], null]);
  };
  const cells = sheet.cells || {}; const styles = sheet.styles || {}; const colW = sheet.colW || {}; const rowH = sheet.rowH || {};
  scan('c', cells, (k) => norm(cells[k]));
  scan('s', styles, (k) => { const st = styles[k]; return !st ? null : st === base.sr[k] ? base.s[k] : JSON.stringify(st); });
  scan('w', colW, (k) => norm(colW[k]));
  scan('h', rowH, (k) => norm(rowH[k]));
  for (const k of ['rows', 'cols', 'frz', 'tipos', 'merges', 'cf', 'vista']) {
    if (k === 'vista' && !vista) continue;
    const b = current(sheet, 'm', k);
    if (base.m[k] !== b) out.push(['m', k, base.m[k], b]);
  }
  return out;
}

// Pone la base al día con lo registrado (sin volver a copiar toda la planilla); los ajustes del Reporte, siempre
export function advance(base, changes, sheet) {
  for (const [kind, k, before, after] of changes) {
    if (kind === 'm') { base.m[k] = after; continue; }
    if (after == null) delete base[kind][k]; else base[kind][k] = after;
    if (before == null && after != null) base.n[kind]++;
    else if (before != null && after == null) base.n[kind]--;
    if (kind === 's') { if (after == null) delete base.sr[k]; else base.sr[k] = sheet.styles[k]; }
  }
  base.m.vista = current(sheet, 'm', 'vista');
  return base;
}

// Aplica un cambio hacia atrás (undo = true) o hacia adelante. Solo toca las claves que siguen como las dejó el cambio.
// Devuelve { done, skipped } (cantidad de claves). Los ajustes del Reporte que no coinciden no cuentan como salteados.
export function apply(sheet, changes, undo) {
  let done = 0; let skipped = 0;
  for (const ch of changes) {
    const [kind, k, before, after] = ch;
    const want = undo ? after : before; const to = undo ? before : after;
    const now = current(sheet, kind, k);
    if (now === want || (kind === 'm' && (k === 'rows' || k === 'cols'))) {
      if (kind === 'm' && (k === 'rows' || k === 'cols')) {
        // El tamaño se corre por lo que cambió (otra persona pudo agrandarlo mientras tanto)
        const v = Math.max(1, now + (to - want));
        if (v !== now) { put(sheet, kind, k, v); done++; }
      } else { put(sheet, kind, k, to); done++; }
    } else if (!(kind === 'm' && k === 'vista') && now !== to) skipped++;
  }
  return { done, skipped };
}

// Texto corto de un cambio sin nombre propio (escribir en una celda, la Ficha…)
export function autoLabel(changes, refName = (k) => k) {
  const cells = changes.filter((x) => x[0] === 'c');
  if (cells.length === 1 && changes.length === 1) return `Celda ${refName(cells[0][1])}`;
  if (cells.length && cells.length === changes.length) return `${cells.length} celdas`;
  if (changes.every((x) => x[0] === 'm' && (x[1] === 'rows' || x[1] === 'cols'))) return 'Tamaño de la grilla';
  return `${changes.length} cambios`;
}

// Historial por planilla (en memoria): { undo: [entrada], redo: [entrada] }; entrada = { n, t, label, ch, sig }
export const MAX_ENTRIES = 100;
export const MAX_CHANGES = 400000; // en total, sumando las entradas de una planilla (insertar filas en una planilla enorme)
const sigOf = (ch) => (ch.length <= 3 ? ch.map((x) => `${x[0]}:${x[1]}`).join('|') : null);
let seq = 0;

export function makeHistory() {
  const per = new Map();
  const of = (id) => { let h = per.get(id); if (!h) { h = { undo: [], redo: [] }; per.set(id, h); } return h; };
  return {
    of,
    drop(id) { per.delete(id); },
    // Historiales de un archivo: el de la primera hoja (id) y los de las demás (id#hoja) (v0.0.31)
    ofFile(id) { const out = []; for (const [k, h] of per) if (k === id || k.startsWith(`${id}#`)) out.push(h); return out; },
    // Intercambia dos historiales (v0.0.31: borrar la primera hoja guardada, que toma el lugar de la siguiente)
    swap(a, b) { const x = per.get(a); const y = per.get(b); if (y) per.set(a, y); else per.delete(a); if (x) per.set(b, x); else per.delete(b); },
    // Suma un cambio. Escribir de a una letra en el mismo campo (Ficha) dentro de 1,5 s se junta con el anterior.
    push(id, ch, label, { join = true, now = Date.now() } = {}) {
      if (!ch.length) return null;
      const h = of(id);
      const sig = sigOf(ch);
      const last = h.undo[h.undo.length - 1];
      h.redo = [];
      if (join && !label && last && !last.label && sig && last.sig === sig && now - last.t < 1500) {
        for (let i = 0; i < ch.length; i++) last.ch[i][3] = ch[i][3];
        last.t = now;
        // Si volvió a quedar como estaba, la entrada sobra
        if (last.ch.every((x) => x[2] === x[3])) h.undo.pop();
        return last;
      }
      const e = { n: ++seq, t: now, label: label || '', ch, sig };
      h.undo.push(e);
      let total = h.undo.reduce((a, x) => a + x.ch.length, 0);
      while (h.undo.length > 1 && (h.undo.length > MAX_ENTRIES || total > MAX_CHANGES)) total -= h.undo.shift().ch.length;
      return e;
    },
  };
}

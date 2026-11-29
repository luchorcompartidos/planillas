// Modelo Yjs de una planilla (Etapa 2c-1, v0.0.14): sincronización por celda, como las notas de ANote... (sync.js).
//
// Cada planilla de la cuenta tiene, además del archivo de IndexedDB (store.js, la copia de trabajo de main.js), un
// documento Yjs con los mismos datos, celda por celda:
//   'cells'  { "A1": "texto" }            'styles' { "A1": JSON del formato (b, i, fc, bg, …) }
//   'colW'   { "0": ancho en caracteres } 'rowH'   { "0": alto en puntos }
//   'm'      { name, created, updated, rows, cols, vista (JSON), frz (JSON: filas/columnas inmovilizadas, v0.0.15),
//              tipos (JSON: tipo de cada columna para la Ficha, v0.0.24; {} = ninguno, así sacarlos también se sincroniza),
//              merges (JSON: celdas combinadas ['A1:C1', …], v0.0.25; [] = ninguna) }
// La vista (Reporte / Ficha / Grilla) no va: es de cada dispositivo.
// Yjs fusiona los cambios de varios dispositivos sin importar el orden: si dos personas cambian celdas distintas, quedan
// las dos; si cambian la misma, queda una de las dos (la misma en todos los dispositivos). El formato de una celda se
// guarda entero (no se mezcla negrita de uno con color de otro en la misma celda).
// El estado se guarda en otra base de IndexedDB ('planillas-y', almacén 'docs', clave `${uid}/${id}`), aparte de los
// archivos, así store.js y main.js no cambian.
import * as Y from 'yjs';

export const LOCAL = 'local';
export const REMOTE = 'remote';
const MAPS = ['cells', 'styles', 'colW', 'rowH'];

export const newDoc = () => new Y.Doc();
export const fromBytes = (bytes) => { const d = new Y.Doc(); Y.applyUpdate(d, bytes, REMOTE); return d; };
export const merge = (ydoc, bytes) => Y.applyUpdate(ydoc, bytes, REMOTE);
export const stateBytes = (ydoc) => Y.encodeStateAsUpdate(ydoc);

const enc = { cells: (v) => String(v), styles: (v) => JSON.stringify(v), colW: (v) => Number(v), rowH: (v) => Number(v) };
const dec = { cells: (v) => v, styles: (v) => { try { return JSON.parse(v); } catch { return {}; } }, colW: (v) => v, rowH: (v) => v };
const JSON_META = new Set(['vista', 'frz', 'tipos', 'merges']);
const metaVal = (file, k) => (JSON_META.has(k) ? (file[k] == null ? undefined : JSON.stringify(file[k])) : file[k]);
// frz = { r, c } (cuántas filas y columnas quedan fijas; { r: 0, c: 0 } = «Movilizar», así sacarlo también se sincroniza)
const META = ['name', 'created', 'updated', 'rows', 'cols', 'vista', 'frz', 'tipos', 'merges'];

// Pasa al documento lo que cambió en el archivo. prev = el archivo anterior de main.js (si se sabe): solo se toman las
// claves que main.js cambió desde entonces, así un archivo viejo de main.js (que todavía no recargó lo que llegó de
// otro dispositivo) no deshace lo de los demás. Sin prev: todo lo que difiere del documento.
export function applyFile(ydoc, file, prev = null, origin = LOCAL) {
  let n = 0;
  ydoc.transact(() => {
    for (const name of MAPS) {
      const ym = ydoc.getMap(name);
      const now = file[name] || {};
      const before = prev ? prev[name] || {} : null;
      const keys = new Set(Object.keys(now));
      if (before) Object.keys(before).forEach((k) => keys.add(k)); else for (const k of ym.keys()) keys.add(k);
      for (const k of keys) {
        const has = Object.prototype.hasOwnProperty.call(now, k) && now[k] !== undefined && now[k] !== null && !(name === 'cells' && now[k] === '');
        const v = has ? enc[name](now[k]) : undefined;
        if (before) {
          const hb = Object.prototype.hasOwnProperty.call(before, k) && before[k] != null && !(name === 'cells' && before[k] === '');
          const vb = hb ? enc[name](before[k]) : undefined;
          if (v === vb) continue; // main.js no lo cambió
        }
        const cur = ym.get(k);
        if (v === undefined) { if (cur !== undefined) { ym.delete(k); n++; } } else if (cur !== v) { ym.set(k, v); n++; }
      }
    }
    const ym = ydoc.getMap('m');
    for (const k of META) {
      const v = metaVal(file, k);
      if (prev && v === metaVal(prev, k)) continue;
      const cur = ym.get(k);
      if (v === undefined) { if (cur !== undefined) { ym.delete(k); n++; } } else if (cur !== v) { ym.set(k, v); n++; }
    }
  }, origin);
  return n;
}

// El archivo que corresponde al documento (sin id ni vista: los pone quien lo usa)
export function toFile(ydoc) {
  const out = {};
  for (const name of MAPS) {
    const o = {};
    ydoc.getMap(name).forEach((v, k) => { o[k] = dec[name](v); });
    out[name] = o;
  }
  const m = ydoc.getMap('m');
  out.name = m.get('name') || 'Planilla';
  out.created = m.get('created') || Date.now();
  out.updated = m.get('updated') || out.created;
  const vista = m.get('vista');
  if (vista) { try { out.vista = JSON.parse(vista); } catch { /* nada */ } }
  const frz = m.get('frz');
  if (frz) { try { out.frz = JSON.parse(frz); } catch { /* nada */ } }
  const tipos = m.get('tipos');
  if (tipos) { try { out.tipos = JSON.parse(tipos); } catch { /* nada */ } }
  const merges = m.get('merges');
  if (merges) { try { out.merges = JSON.parse(merges); } catch { /* nada */ } }
  // Filas y columnas: las guardadas, pero nunca menos que las que tienen datos (lo que llegó de otro dispositivo)
  let mr = -1; let mc = -1;
  for (const k of [...Object.keys(out.cells), ...Object.keys(out.styles)]) {
    const p = /^([A-Z]+)(\d+)$/.exec(k);
    if (!p) continue;
    let c = 0;
    for (const ch of p[1]) c = c * 26 + (ch.charCodeAt(0) - 64);
    mr = Math.max(mr, Number(p[2]) - 1); mc = Math.max(mc, c - 1);
  }
  out.rows = Math.max(Number(m.get('rows')) || 0, mr + 1);
  out.cols = Math.max(Number(m.get('cols')) || 0, mc + 1);
  return out;
}

// ¿El archivo muestra lo mismo que el documento? (celdas, formato, anchos, altos y nombre)
export function sameContent(ydoc, file) {
  const a = toFile(ydoc);
  for (const name of MAPS) {
    const x = a[name]; const y = file[name] || {};
    const kx = Object.keys(x); const ky = Object.keys(y).filter((k) => y[k] != null && !(name === 'cells' && y[k] === ''));
    if (kx.length !== ky.length) return false;
    for (const k of kx) if (enc[name](x[k]) !== enc[name](y[k] ?? '')) return false;
  }
  return a.name === (file.name || 'Planilla');
}

// ---------- Texto base64 (las partes de Firestore guardan texto) ----------
export function toB64(bytes) {
  let s = '';
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode.apply(null, bytes.subarray(i, i + 0x8000));
  return btoa(s);
}
export function fromB64(text) {
  const s = atob(text);
  const out = new Uint8Array(s.length);
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i);
  return out;
}

// ---------- Guardado del estado en IndexedDB ('planillas-y') ----------
let dbp = null;
const mem = new Map(); // sin IndexedDB: solo en memoria (al recargar se arma de nuevo desde la nube)
function openDb() {
  if (dbp) return dbp;
  dbp = new Promise((resolve) => {
    try {
      if (!('indexedDB' in window)) { resolve(null); return; }
      const req = indexedDB.open('planillas-y', 1);
      req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains('docs')) req.result.createObjectStore('docs'); };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch { resolve(null); }
  });
  return dbp;
}
function tx(db, mode, fn) {
  return new Promise((resolve, reject) => {
    const t = db.transaction('docs', mode);
    const r = fn(t.objectStore('docs'));
    let out;
    if (r) r.onsuccess = () => { out = r.result; };
    t.oncomplete = () => resolve(out);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}
export async function loadState(key) {
  const db = await openDb();
  if (!db) return mem.get(key) || null;
  try { const v = await tx(db, 'readonly', (st) => st.get(key)); return v ? new Uint8Array(v) : null; } catch { return null; }
}
export async function saveState(key, bytes) {
  const db = await openDb();
  if (!db) { mem.set(key, bytes); return; }
  try { await tx(db, 'readwrite', (st) => st.put(bytes, key)); } catch (e) { console.warn('Planillas: guardar el estado de la planilla', e); }
}
export async function dropState(key) {
  const db = await openDb();
  mem.delete(key);
  if (!db) return;
  try { await tx(db, 'readwrite', (st) => st.delete(key)); } catch { /* nada */ }
}

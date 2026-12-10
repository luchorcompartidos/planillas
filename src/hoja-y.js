// Modelo Yjs de una planilla (Etapa 2c-1, v0.0.14): sincronización por celda, como las notas de ANote... (sync.js).
//
// Cada planilla de la cuenta tiene, además del archivo de IndexedDB (store.js, la copia de trabajo de main.js), un
// documento Yjs con los mismos datos, celda por celda:
//   'cells'  { "A1": "texto" }            'styles' { "A1": JSON del formato (b, i, fc, bg, …) }
//   'colW'   { "0": ancho en caracteres } 'rowH'   { "0": alto en puntos }
//   'm'      { name, created, updated, rows, cols, vista (JSON), frz (JSON: filas/columnas inmovilizadas, v0.0.15),
//              tipos (JSON: tipo de cada columna para la Ficha, v0.0.24; {} = ninguno, así sacarlos también se sincroniza),
//              merges (JSON: celdas combinadas ['A1:C1', …], v0.0.25; [] = ninguna) }
// La vista (Reporte / Ficha / Grilla) no va: es de cada dispositivo. Varias hojas (v0.0.27): más abajo, antes de applyFile.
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
const JSON_META = new Set(['vista', 'frz', 'tipos', 'merges', 'cf', 'xl']);
const metaVal = (file, k) => (JSON_META.has(k) ? (file[k] == null ? undefined : JSON.stringify(file[k])) : file[k]);
// frz = { r, c } (cuántas filas y columnas quedan fijas; { r: 0, c: 0 } = «Movilizar», así sacarlo también se sincroniza)
// tc (v0.2.2): color de la pestaña de la hoja ('#RRGGBB'); las versiones viejas lo ignoran sin borrarlo
// cf (v0.2.3): reglas de formato condicional (JSON; [] = ninguna, así sacarlas también se sincroniza); las versiones viejas lo ignoran sin borrarlo
// xl (v0.2.6): planillas y hojas que usan sus fórmulas, por id (main.js: xlFix), para que renombrarlas no corte el vínculo
const META = ['name', 'created', 'updated', 'rows', 'cols', 'vista', 'frz', 'tipos', 'merges', 'tc', 'cf', 'xl'];

// Varias hojas (v0.0.27, hojas.js): la primera hoja ('0') sigue en los mapas de siempre; cada hoja más (id X) tiene los
// suyos: 'h:X:cells', 'h:X:styles', 'h:X:colW', 'h:X:rowH' y 'h:X:m' { rows, cols, vista, frz, tipos, merges }. La lista
// de hojas va en 'hl' { X: JSON { n: nombre, o: orden } } ('0' solo si se le cambió el nombre o el orden). Una hoja
// borrada sale de 'hl' y se vacían sus mapas (si otro escribía en ella al mismo tiempo, lo suyo queda sin hoja y no se ve).
const HMETA = ['rows', 'cols', 'vista', 'frz', 'tipos', 'merges', 'tc', 'cf'];
const mapName = (id, name) => (id === '0' ? name : `h:${id}:${name}`);
const hojasArr = (f) => (f && Array.isArray(f.hojas) ? f.hojas.filter((h) => h && h.id && h.id !== '0') : []);
const hl0 = (f) => (f && (f.hn || Number(f.ho)) ? JSON.stringify({ n: f.hn || 'Hoja1', o: Number(f.ho) || 0 }) : undefined);
const hlOf = (h) => JSON.stringify({ n: h.n || 'Hoja', o: Number(h.o) || 0 });

function applyMaps(ydoc, id, now0, before0) {
  let n = 0;
  for (const name of MAPS) {
    const ym = ydoc.getMap(mapName(id, name));
    const now = now0[name] || {};
    const before = before0 ? before0[name] || {} : null;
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
  return n;
}
function applyMeta(ym, keys, now, before) {
  let n = 0;
  for (const k of keys) {
    const v = metaVal(now, k);
    if (before && v === metaVal(before, k)) continue;
    const cur = ym.get(k);
    if (v === undefined) { if (cur !== undefined) { ym.delete(k); n++; } } else if (cur !== v) { ym.set(k, v); n++; }
  }
  return n;
}
function setVal(ym, k, v) {
  const cur = ym.get(k);
  if (v === undefined) { if (cur === undefined) return 0; ym.delete(k); return 1; }
  if (cur === v) return 0;
  ym.set(k, v); return 1;
}
function dropHoja(ydoc, id) {
  let n = 0;
  for (const name of [...MAPS, 'm']) {
    const ym = ydoc.getMap(mapName(id, name));
    for (const k of Array.from(ym.keys())) { ym.delete(k); n++; }
  }
  return n;
}

// Pasa al documento lo que cambió en el archivo (guardado: lo de arriba es la primera hoja, ver hojas.js). prev = el
// archivo anterior de main.js (si se sabe): solo se toman las claves que main.js cambió desde entonces, así un archivo
// viejo de main.js (que todavía no recargó lo que llegó de otro dispositivo) no deshace lo de los demás. Sin prev: todo
// lo que difiere del documento.
export function applyFile(ydoc, file, prev = null, origin = LOCAL) {
  let n = 0;
  ydoc.transact(() => {
    n += applyMaps(ydoc, '0', file, prev);
    n += applyMeta(ydoc.getMap('m'), META, file, prev);
    // Hojas (v0.0.27)
    const hl = ydoc.getMap('hl');
    const v0 = hl0(file);
    if (!prev || v0 !== hl0(prev)) n += setVal(hl, '0', v0);
    const now = hojasArr(file);
    const ids = new Set(now.map((h) => h.id));
    const before = prev ? new Map(hojasArr(prev).map((h) => [h.id, h])) : null;
    for (const h of now) {
      const b = before ? before.get(h.id) || {} : null; // hoja nueva desde prev: todo lo suyo
      const v = hlOf(h);
      if (!b || !b.id || v !== hlOf(b)) n += setVal(hl, h.id, v);
      n += applyMaps(ydoc, h.id, h, b);
      n += applyMeta(ydoc.getMap(mapName(h.id, 'm')), HMETA, h, b);
    }
    // Borradas: con prev, las que main.js sacó; sin prev, las del documento que el archivo no tiene
    const gone = before ? [...before.keys()].filter((id) => !ids.has(id)) : Array.from(hl.keys()).filter((id) => id !== '0' && !ids.has(id));
    for (const id of gone) { if (hl.get(id) !== undefined) { hl.delete(id); n++; } n += dropHoja(ydoc, id); }
  }, origin);
  return n;
}

function mapsToObj(ydoc, id, out) {
  for (const name of MAPS) {
    const o = {};
    ydoc.getMap(mapName(id, name)).forEach((v, k) => { o[k] = dec[name](v); });
    out[name] = o;
  }
}
function jsonMeta(m, out, keys) {
  for (const k of keys) {
    const v = m.get(k);
    if (v) { try { out[k] = JSON.parse(v); } catch { /* nada */ } }
  }
}
function sizeOf(m, out) {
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
}
const parseHl = (v) => { try { const x = JSON.parse(v); return x && typeof x === 'object' ? x : {}; } catch { return {}; } };

// El archivo que corresponde al documento (sin id ni vista: los pone quien lo usa; ver keepViews). Siempre trae
// «hojas» (vacía si hay una sola), así al mezclarlo con el archivo de acá no quedan hojas borradas en otro lado.
export function toFile(ydoc) {
  const out = {};
  mapsToObj(ydoc, '0', out);
  const m = ydoc.getMap('m');
  out.name = m.get('name') || 'Planilla';
  out.created = m.get('created') || Date.now();
  out.updated = m.get('updated') || out.created;
  jsonMeta(m, out, ['vista', 'frz', 'tipos', 'merges', 'cf', 'xl']);
  out.tc = m.get('tc') ? String(m.get('tc')) : undefined; // explícito: al mezclar ({ ...f, ...toFile }) un color sacado no vuelve
  sizeOf(m, out);
  const hl = ydoc.getMap('hl');
  const h0 = hl.get('0');
  if (h0) {
    const x = parseHl(h0);
    out.hn = x.n && x.n !== 'Hoja1' ? String(x.n) : undefined;
    out.ho = Number(x.o) || undefined;
  } else { out.hn = undefined; out.ho = undefined; }
  out.hojas = [];
  hl.forEach((v, id) => {
    if (id === '0') return;
    const x = parseHl(v);
    const h = { id, n: String(x.n || 'Hoja'), o: Number(x.o) || 0 };
    mapsToObj(ydoc, id, h);
    const hm = ydoc.getMap(mapName(id, 'm'));
    jsonMeta(hm, h, ['vista', 'frz', 'tipos', 'merges', 'cf']);
    if (hm.get('tc')) h.tc = String(hm.get('tc'));
    sizeOf(hm, h);
    out.hojas.push(h);
  });
  out.hojas.sort((a, b) => a.o - b.o || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  return out;
}
// La vista (Reporte, Ficha, Grilla) de cada hoja es de cada dispositivo: la de las hojas más (la de la primera la pone
// nube.js, como antes) la toma del archivo de acá (local)
export function keepViews(file, local) {
  const lv = new Map(hojasArr(local).map((h) => [h.id, h.view]));
  for (const h of hojasArr(file)) { const v = lv.get(h.id); if (v) h.view = v; else delete h.view; }
  return file;
}

function sameMaps(x, y) {
  for (const name of MAPS) {
    const a = x[name] || {}; const b = y[name] || {};
    const ka = Object.keys(a); const kb = Object.keys(b).filter((k) => b[k] != null && !(name === 'cells' && b[k] === ''));
    if (ka.length !== kb.length) return false;
    for (const k of ka) if (enc[name](a[k]) !== enc[name](b[k] ?? '')) return false;
  }
  return true;
}
// ¿El archivo muestra lo mismo que el documento? (celdas, formato, anchos, altos y nombre; también de cada hoja)
export function sameContent(ydoc, file) {
  const a = toFile(ydoc);
  if (!sameMaps(a, file) || a.name !== (file.name || 'Planilla')) return false;
  if ((a.hn || 'Hoja1') !== (file.hn || 'Hoja1') || (Number(a.ho) || 0) !== (Number(file.ho) || 0) || (a.tc || '') !== (file.tc || '')) return false;
  const fh = new Map(hojasArr(file).map((h) => [h.id, h]));
  if (fh.size !== a.hojas.length) return false;
  for (const h of a.hojas) {
    const b = fh.get(h.id);
    if (!b || h.n !== (b.n || 'Hoja') || h.o !== (Number(b.o) || 0) || (h.tc || '') !== (b.tc || '') || !sameMaps(h, b)) return false;
  }
  return true;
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

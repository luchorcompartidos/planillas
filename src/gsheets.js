// Google Sheets en vivo (paso 22a, v0.0.32): trabajar desde la app sobre una hoja de cálculo de Google que otra
// persona puede estar editando a la vez.
// - Permiso solo para los archivos que la persona elige (drive.file, sin revisión de Google): en el APK con el
//   inicio nativo de Google que ya está (plugin @capacitor-firebase/authentication, solo trae el token: no toca la
//   sesión de la app); en la web con Google Identity Services (ventana de Google). Vence a la hora: se pide de nuevo
//   con «Reconectar» (lo escrito mientras tanto espera).
// - Se elige la hoja con el selector de Google (Google Picker, es web: a confirmar que ande dentro del APK).
// - Se lee y se escribe celda por celda con la API de Google Sheets (no el archivo entero): lo del otro no se pisa
//   salvo en la misma celda (queda lo último). Mientras la hoja está abierta y la app a la vista, se consulta cada
//   8 s («casi en vivo»; Google no avisa al instante a una app sin servidor propio).
// - 22a: solo la primera pestaña y solo los valores (las fórmulas que el motor propio entiende viajan traducidas;
//   las demás se ven con el resultado de Google).
// - 22b (v0.0.33): el formato que maneja la app va y viene (negrita, cursiva, subrayado, tachado, colores, fuente y
//   tamaño, alineación, «Ajustar texto», bordes, combinadas, anchos de columna y altos de fila), mandando solo lo que
//   cambió de cada celda (máscara de campos): lo que la app no maneja (formato de número, condicional, notas, filtros…)
//   queda como está en Google. Insertar y borrar filas o columnas en la app va a Google como insertar/borrar de
//   verdad (insertDimension / deleteDimension): ahí se corre todo, también lo que la app no ve.
// La planilla queda guardada como las demás (IndexedDB) con f.g = { id, sid, tab, url }; no va a la nube propia.
// Lo último que se sabe de Google (la «base», para saber qué cambió de cada lado) va en localStorage:
// { cells, semi, fmt: 1, st (formato por celda, solo lo que maneja la app), mg (combinadas), cw/rh (anchos y altos que
// no son los de Google), rc/cc (tamaño de la pestaña en Google), ops (insertar/borrar todavía sin mandar), v }.
import { Capacitor } from '@capacitor/core';
import { firebaseConfig } from './firebase-config.js';
import { getFile, putFile } from './store.js';
import { toNumber, isNum, parseRef, ref, parseRange, rangeName } from './refs.js';
import { isFormula, toGoogle, fromGoogle, shiftRefs } from './formulas.js';

const native = Capacitor.isNativePlatform();
const nativeAuthModule = () => import('@capacitor-firebase/authentication'); // el módulo, no el plugin (thenable)
const SCOPE = 'https://www.googleapis.com/auth/drive.file';
const WEB_CLIENT = '954988997127-bqdn2bvjk11ppvvgh0vidkl0l9n3or7a.apps.googleusercontent.com'; // cliente web de notas-pro-2026
const PROJECT_NUMBER = '954988997127'; // appId del selector: el permiso drive.file queda para esta app
const API = 'https://sheets.googleapis.com/v4/spreadsheets';
const POLL_MS = 8000;
const SEND_MS = 700;
const BASE_KEY = (id) => `planillas-g-${id}`;
const TOKEN_KEY = 'planillas-g-token';

let H = null; // ganchos de main.js: { flush, busy (celdas que se están escribiendo), reload(id, n), status(id) }
let token = null; // { t, exp }
let watching = null; // id de la planilla abierta, si es una hoja de Google
let timer = 0;
let chain = Promise.resolve(); // de a una operación con Google por vez
let state = { st: 'idle', msg: '', at: 0 }; // idle | sync | ok | offline | auth | error
let sendTimer = 0;

export function initGoogleSheets(hooks) {
  H = hooks;
  try { const t = JSON.parse(sessionStorage.getItem(TOKEN_KEY) || 'null'); if (t && t.exp > Date.now() + 60000) token = t; } catch { /* nada */ }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && watching) schedule(300); });
  window.addEventListener('online', () => { if (watching) schedule(300); });
}
export const status = () => ({ ...state });
const setState = (st, msg = '') => {
  state = { st, msg, at: st === 'ok' ? Date.now() : state.at };
  if (H && watching) H.status(watching);
};
export const sheetUrl = (g) => `https://docs.google.com/spreadsheets/d/${encodeURIComponent(g.id)}/edit${g.sid != null ? `#gid=${g.sid}` : ''}`;

// ---------- Scripts de Google (cargados solo al usarlos) ----------
const scripts = new Map();
function loadScript(src) {
  if (!scripts.has(src)) {
    scripts.set(src, new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = src; s.async = true;
      s.onload = () => resolve();
      s.onerror = () => { scripts.delete(src); reject(Object.assign(new Error('No se pudo cargar Google (¿sin conexión?)'), { offline: true })); };
      document.head.appendChild(s);
    }));
  }
  return scripts.get(src);
}
const loadGis = () => loadScript('https://accounts.google.com/gsi/client');
async function loadPicker() {
  await loadScript('https://apis.google.com/js/api.js');
  if (window.google && window.google.picker) return;
  await new Promise((resolve, reject) => window.gapi.load('picker', { callback: resolve, onerror: () => reject(new Error('No se pudo cargar el selector de Google')) }));
}
// Al abrir Mis planillas en la web: así el clic en «Abrir hoja de Google» abre la ventana sin que el navegador la
// bloquee (tiene que salir enseguida después del toque)
export function preload() { if (!native) loadGis().catch(() => {}); }

// ---------- Permiso (token de acceso) ----------
const tokenOk = () => token && token.exp > Date.now() + 60000;
function keepToken(t, secs) {
  token = { t, exp: Date.now() + Math.max(60, (secs || 3600) - 120) * 1000 };
  try { sessionStorage.setItem(TOKEN_KEY, JSON.stringify(token)); } catch { /* nada */ }
}
function dropToken() { token = null; try { sessionStorage.removeItem(TOKEN_KEY); } catch { /* nada */ } }
// Pide el permiso a Google (con lo que se ve: selector de cuentas o ventana). Solo desde un toque de la persona.
export async function connect() {
  if (native) {
    const { FirebaseAuthentication } = await nativeAuthModule();
    let res;
    try {
      res = await FirebaseAuthentication.signInWithGoogle({ scopes: [SCOPE], useCredentialManager: true });
    } catch (e1) {
      if (/cancel/i.test(String(e1?.message || '')) && !/no credential/i.test(String(e1?.message || ''))) throw Object.assign(e1, { cancel: true });
      console.warn('Planillas: Credential Manager falló (Google Sheets), se prueba el método clásico', e1);
      try {
        res = await FirebaseAuthentication.signInWithGoogle({ scopes: [SCOPE], useCredentialManager: false });
      } catch (e2) {
        if (/cancel|12501/i.test(String(e2?.message || ''))) throw Object.assign(e2, { cancel: true });
        e2.message = `${e2?.message || e2} (antes, método nuevo: ${e1?.message || e1})`;
        throw e2;
      }
    }
    const t = res?.credential?.accessToken;
    if (!t) throw new Error('Google no devolvió el permiso para las planillas');
    keepToken(t, 3600);
    return;
  }
  await loadGis();
  await new Promise((resolve, reject) => {
    const client = window.google.accounts.oauth2.initTokenClient({
      client_id: WEB_CLIENT,
      scope: SCOPE,
      callback: (r) => {
        if (r && r.access_token) { keepToken(r.access_token, Number(r.expires_in)); resolve(); } else reject(new Error(r?.error_description || r?.error || 'Google no dio el permiso'));
      },
      error_callback: (e) => reject(Object.assign(new Error(e?.message || e?.type || 'Ventana de Google cerrada'), { cancel: e?.type === 'popup_closed', popup: e?.type === 'popup_failed_to_open' })),
    });
    client.requestAccessToken({ prompt: '' });
  });
}
export const connected = () => tokenOk();

// Selector de Google: devuelve { id, name } o null si se cerró
export async function pick() {
  if (!tokenOk()) await connect();
  await loadPicker();
  const P = window.google.picker;
  return new Promise((resolve) => {
    const view = new P.DocsView(P.ViewId.SPREADSHEETS).setMode(P.DocsViewMode.LIST).setIncludeFolders(true);
    const w = Math.min(1051, Math.max(320, window.innerWidth - 8));
    const h = Math.min(650, Math.max(360, window.innerHeight - 8));
    const picker = new P.PickerBuilder()
      .addView(view)
      .setOAuthToken(token.t)
      .setDeveloperKey(firebaseConfig.apiKey)
      .setAppId(PROJECT_NUMBER)
      .setOrigin(`${window.location.protocol}//${window.location.host}`)
      .setLocale('es')
      .setTitle('Elegí una hoja de cálculo de Google')
      .setSize(w, h)
      .setCallback((d) => {
        const a = d[P.Response.ACTION];
        if (a === P.Action.PICKED) { const doc = d[P.Response.DOCUMENTS][0]; resolve({ id: doc[P.Document.ID], name: doc[P.Document.NAME] }); } else if (a === P.Action.CANCEL) resolve(null);
      })
      .build();
    picker.setVisible(true);
  });
}

// ---------- API de Google Sheets ----------
class GError extends Error {}
async function api(path, opts = {}) {
  if (!tokenOk()) throw Object.assign(new GError('Hay que volver a conectar con Google'), { auth: true });
  let r;
  try {
    r = await fetch(`${API}/${path}`, { ...opts, headers: { Authorization: `Bearer ${token.t}`, ...(opts.body ? { 'Content-Type': 'application/json' } : {}) } });
  } catch {
    throw Object.assign(new GError('Sin conexión'), { offline: true });
  }
  if (r.ok) return r.json();
  let body = null; try { body = await r.json(); } catch { /* nada */ }
  const m = String(body?.error?.message || '');
  if (r.status === 401) { dropToken(); throw Object.assign(new GError('Venció el permiso de Google: tocá «Reconectar»'), { auth: true }); }
  if (r.status === 403 && /has not been used|is disabled|not been enabled/i.test(m)) throw Object.assign(new GError('Falta activar la API de Google Sheets en la consola de Google Cloud (proyecto notas-pro-2026)'), { setup: true });
  if (r.status === 403 || r.status === 404) throw Object.assign(new GError(r.status === 404 ? 'No se encontró la hoja en Google (¿se borró, o es de otra cuenta de Google?)' : 'Esa cuenta de Google no tiene permiso para esta hoja'), { gone: true });
  if (r.status === 400 && /Unable to parse range/i.test(m)) throw Object.assign(new GError(m), { range: true });
  if (r.status === 429 || r.status >= 500) throw Object.assign(new GError('Google está ocupado: se reintenta solo'), { offline: true });
  throw new GError(`Google: ${m || r.status}`);
}
const quote = (t) => `'${String(t).replace(/'/g, "''")}'`;
// Configuración regional de la hoja: «;» como separador de argumentos y coma decimal (es_AR, de, fr…) o «,» (en_US, es_MX…)
function semiOf(locale) {
  try { return new Intl.NumberFormat(String(locale || 'en_US').replace('_', '-')).format(1.5).includes(','); } catch { return false; }
}
const numStr = (n) => String(Number(n.toPrecision(15)));

// Celda de Google → texto de la app (lo que se guardaría al escribirla en la app)
function fromCell(v, semi) {
  if (!v) return '';
  const u = v.userEnteredValue || {};
  const fv = v.formattedValue == null ? '' : String(v.formattedValue);
  if (u.formulaValue != null) return fromGoogle(String(u.formulaValue), semi) || fv;
  if (u.numberValue != null) {
    const ty = v.effectiveFormat?.numberFormat?.type;
    if (ty === 'DATE' || ty === 'TIME' || ty === 'DATE_TIME') return fv;
    if (ty === 'PERCENT') return `${numStr(u.numberValue * 100)}%`;
    return numStr(u.numberValue);
  }
  if (u.boolValue != null) return u.boolValue ? 'VERDADERO' : 'FALSO';
  if (u.stringValue != null) return String(u.stringValue);
  return fv;
}
// Texto de la app → valor para Google (USER_ENTERED: como si se escribiera en Google)
function toCell(raw, semi) {
  const t = raw == null ? '' : String(raw);
  if (t === '') return '';
  if (isFormula(t)) { const g = toGoogle(t, semi); return g ? `=${g}` : t; }
  const n = toNumber(t);
  if (n) return n.n;
  if (isNum(t)) return `'${t}`; // «00123», «+54…»: que quede como texto (Google lo tomaría como número)
  if (t === 'VERDADERO' || t === 'FALSO') return t === 'VERDADERO';
  if (/^'/.test(t)) return `'${t}`;
  return t;
}

// ---------- Formato (22b) ----------
// Solo lo que maneja la app, en una forma fija para comparar (la «canónica»): negrita, cursiva, subrayado, tachado,
// color de letra (sin el negro), relleno (sin el blanco), fuente, tamaño, alineación (izquierda/centro/derecha;
// arriba/medio: abajo es lo normal), «Ajustar texto» y bordes. Lo demás del estilo de la app (formato de número…) no
// viaja ni se toca.
const HEXC = /^#[0-9A-F]{6}$/i;
const FKEYS = ['b', 'i', 'u', 's', 'fc', 'bg', 'fn', 'fs', 'ha', 'va', 'wr', 'bd'];
const SIDES = [['t', 'top'], ['r', 'right'], ['b', 'bottom'], ['l', 'left']];
// Bordes de la app (los de Excel) ↔ los de Google
const BD_TO_G = { thin: 'SOLID', hair: 'DOTTED', dotted: 'DOTTED', dashDotDot: 'DOTTED', dashed: 'DASHED', dashDot: 'DASHED', medium: 'SOLID_MEDIUM', mediumDashed: 'DASHED', mediumDashDot: 'DASHED', mediumDashDotDot: 'DASHED', slantDashDot: 'DASHED', thick: 'SOLID_THICK', double: 'DOUBLE' };
const BD_FROM_G = { SOLID: 'thin', DOTTED: 'dotted', DASHED: 'dashed', SOLID_MEDIUM: 'medium', SOLID_THICK: 'thick', DOUBLE: 'double' };
const H_TO = { left: 'left', fill: 'left', center: 'center', centerContinuous: 'center', right: 'right' };
export function canon(st) {
  if (!st || typeof st !== 'object') return null;
  const o = {};
  if (st.b) o.b = 1;
  if (st.i) o.i = 1;
  if (st.u) o.u = 1;
  if (st.s) o.s = 1;
  if (HEXC.test(st.fc || '') && st.fc.toUpperCase() !== '#000000') o.fc = st.fc.toUpperCase();
  if (HEXC.test(st.bg || '') && st.bg.toUpperCase() !== '#FFFFFF') o.bg = st.bg.toUpperCase();
  if (st.fn) o.fn = String(st.fn);
  if (+st.fs > 0) o.fs = Math.round(+st.fs); // Google: tamaños enteros
  if (H_TO[st.ha]) o.ha = H_TO[st.ha];
  if (st.va === 'top') o.va = 'top'; else if (st.va === 'middle' || st.va === 'center') o.va = 'middle';
  if (st.wr) o.wr = 1;
  if (st.bd && typeof st.bd === 'object') {
    const bd = {};
    for (const [k] of SIDES) {
      const x = st.bd[k];
      const g = x && BD_TO_G[x.st];
      if (g) bd[k] = { st: BD_FROM_G[g], c: HEXC.test(x.c || '') ? x.c.toUpperCase() : '#000000' };
    }
    if (Object.keys(bd).length) o.bd = bd;
  }
  return Object.keys(o).length ? o : null;
}
const sameJ = (a, b) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const hexOf = (c) => {
  if (!c || typeof c !== 'object') return null;
  const h = (x) => Math.max(0, Math.min(255, Math.round((+x || 0) * 255))).toString(16).padStart(2, '0');
  return `#${h(c.red)}${h(c.green)}${h(c.blue)}`.toUpperCase();
};
const rgbOf = (hex) => ({ red: parseInt(hex.slice(1, 3), 16) / 255, green: parseInt(hex.slice(3, 5), 16) / 255, blue: parseInt(hex.slice(5, 7), 16) / 255 });
const colorOf = (styleObj, plain) => (styleObj ? hexOf(styleObj.rgbColor) : hexOf(plain)); // themeColor: sin color propio
// userEnteredFormat de Google → canónica
export function fromFmt(f) {
  if (!f) return null;
  const t = f.textFormat || {};
  const o = {};
  if (t.bold) o.b = 1;
  if (t.italic) o.i = 1;
  if (t.underline) o.u = 1;
  if (t.strikethrough) o.s = 1;
  const fc = colorOf(t.foregroundColorStyle, t.foregroundColor); if (fc) o.fc = fc;
  const bg = colorOf(f.backgroundColorStyle, f.backgroundColor); if (bg) o.bg = bg;
  if (t.fontFamily) o.fn = t.fontFamily;
  if (t.fontSize) o.fs = t.fontSize;
  if (f.horizontalAlignment) o.ha = String(f.horizontalAlignment).toLowerCase();
  if (f.verticalAlignment === 'TOP') o.va = 'top'; else if (f.verticalAlignment === 'MIDDLE') o.va = 'middle';
  if (f.wrapStrategy === 'WRAP') o.wr = 1;
  if (f.borders) {
    const bd = {};
    for (const [k, side] of SIDES) {
      const x = f.borders[side];
      const st = x && BD_FROM_G[x.style];
      if (st) bd[k] = { st, c: colorOf(x.colorStyle, x.color) || '#000000' };
    }
    if (Object.keys(bd).length) o.bd = bd;
  }
  return canon(o);
}
// Lo que cambió entre dos canónicas → { userEnteredFormat, fields } para updateCells (solo esos campos)
const FMASK = {
  b: ['textFormat.bold'], i: ['textFormat.italic'], u: ['textFormat.underline'], s: ['textFormat.strikethrough'],
  fc: ['textFormat.foregroundColor', 'textFormat.foregroundColorStyle'], bg: ['backgroundColor', 'backgroundColorStyle'],
  fn: ['textFormat.fontFamily'], fs: ['textFormat.fontSize'], ha: ['horizontalAlignment'], va: ['verticalAlignment'], wr: ['wrapStrategy'],
};
export function fmtPatch(was, now) {
  const a = was || {}; const o = now || {};
  const fields = []; const u = {}; const tf = {};
  for (const k of FKEYS) {
    if (k === 'bd' || sameJ(a[k], o[k])) continue;
    fields.push(...FMASK[k]);
    if (o[k] == null) continue; // en la máscara y sin valor: Google lo vuelve a lo normal
    if (k === 'b') tf.bold = true; else if (k === 'i') tf.italic = true; else if (k === 'u') tf.underline = true; else if (k === 's') tf.strikethrough = true;
    else if (k === 'fc') tf.foregroundColorStyle = { rgbColor: rgbOf(o.fc) }; else if (k === 'fn') tf.fontFamily = o.fn; else if (k === 'fs') tf.fontSize = Math.round(o.fs);
    else if (k === 'bg') u.backgroundColorStyle = { rgbColor: rgbOf(o.bg) };
    else if (k === 'ha') u.horizontalAlignment = o.ha.toUpperCase();
    else if (k === 'va') u.verticalAlignment = o.va === 'top' ? 'TOP' : 'MIDDLE';
    else if (k === 'wr') u.wrapStrategy = 'WRAP';
  }
  const ab = a.bd || {}; const ob = o.bd || {};
  for (const [k, side] of SIDES) {
    if (sameJ(ab[k], ob[k])) continue;
    fields.push(`borders.${side}`);
    if (ob[k]) { u.borders = u.borders || {}; u.borders[side] = { style: BD_TO_G[ob[k].st], colorStyle: { rgbColor: rgbOf(ob[k].c) } }; }
  }
  if (!fields.length) return null;
  if (Object.keys(tf).length) u.textFormat = tf;
  return { userEnteredFormat: u, fields: fields.map((x) => `userEnteredFormat.${x}`).join(',') };
}
// Anchos y altos: Google en píxeles (normal: 100 de ancho y 21 de alto); la app como Excel (caracteres y puntos)
const G_COL = 100; const G_ROW = 21;
const wFromPx = (px) => Math.round(((px - 5) / 7) * 100) / 100;
const pxFromW = (w) => Math.max(2, Math.round(w * 7 + 5));
const hFromPx = (px) => Math.round(px * 75) / 100;
const pxFromH = (h) => Math.max(2, Math.round((h * 4) / 3));
// Lo de la app llevado a lo que Google puede guardar (píxeles enteros): para comparar sin falsas diferencias
const normW = (x) => (x == null ? null : wFromPx(pxFromW(+x)));
const normH = (x) => (x == null ? null : hFromPx(pxFromH(+x)));
// Combinadas como las guarda la app («A1:B2»), ordenadas para comparar
const mgList = (list) => [...new Set((Array.isArray(list) ? list : []).map((x) => { const R = parseRange(x); return R && (R.r2 > R.r1 || R.c2 > R.c1) ? rangeName(R) : null; }).filter(Boolean))].sort();
const gridRange = (sid, R) => ({ sheetId: sid, startRowIndex: R.r1, endRowIndex: R.r2 + 1, startColumnIndex: R.c1, endColumnIndex: R.c2 + 1 });

// Datos de la hoja: { title, locale, sid, tab, cells: { A1: texto }, st, mg, cw, rh, rc, cc }
async function readSheet(g) {
  const fields = 'properties(title,locale),sheets(properties(sheetId,title,index,gridProperties(rowCount,columnCount)),merges,'
    + 'data(startRow,startColumn,rowMetadata(pixelSize),columnMetadata(pixelSize),rowData(values(formattedValue,userEnteredValue,effectiveFormat.numberFormat.type,'
    + 'userEnteredFormat(textFormat,backgroundColor,backgroundColorStyle,horizontalAlignment,verticalAlignment,wrapStrategy,borders)))))';
  let d;
  try {
    d = await api(`${encodeURIComponent(g.id)}?ranges=${encodeURIComponent(quote(g.tab))}&fields=${encodeURIComponent(fields)}`);
  } catch (e) {
    if (!e.range) throw e;
    d = null; // la pestaña cambió de nombre (o se borró): se busca por su número
  }
  if (!d) {
    const m = await api(`${encodeURIComponent(g.id)}?fields=${encodeURIComponent('sheets.properties(sheetId,title,index)')}`);
    const list = (m.sheets || []).map((s) => s.properties).sort((a, b) => a.index - b.index);
    const p = list.find((x) => x.sheetId === g.sid) || list[0];
    if (!p) throw new GError('La hoja de Google no tiene pestañas');
    return readSheet({ ...g, tab: p.title, sid: p.sheetId });
  }
  const sh = (d.sheets || [])[0];
  if (!sh) throw new GError('No se pudo leer la pestaña');
  const semi = semiOf(d.properties?.locale);
  const cells = {}; const st = {}; const cw = {}; const rh = {};
  for (const block of sh.data || []) {
    const r0 = block.startRow || 0; const c0 = block.startColumn || 0;
    (block.rowData || []).forEach((row, i) => {
      (row.values || []).forEach((v, j) => {
        const k = ref(r0 + i, c0 + j);
        const x = fromCell(v, semi); if (x !== '') cells[k] = x;
        const f = v && fromFmt(v.userEnteredFormat); if (f) st[k] = f;
      });
    });
    (block.columnMetadata || []).forEach((m, j) => { const px = m && m.pixelSize; if (px && px !== G_COL) cw[c0 + j] = wFromPx(px); });
    (block.rowMetadata || []).forEach((m, i) => { const px = m && m.pixelSize; if (px && px !== G_ROW) rh[r0 + i] = hFromPx(px); });
  }
  const mg = mgList((sh.merges || []).map((x) => rangeName({ r1: x.startRowIndex || 0, c1: x.startColumnIndex || 0, r2: (x.endRowIndex || 1) - 1, c2: (x.endColumnIndex || 1) - 1 })));
  const gp = sh.properties.gridProperties || {};
  return { title: d.properties?.title || '', semi, sid: sh.properties.sheetId, tab: sh.properties.title, cells, st, mg, cw, rh, rc: gp.rowCount || 0, cc: gp.columnCount || 0 };
}
async function meta(id) {
  const m = await api(`${encodeURIComponent(id)}?fields=${encodeURIComponent('properties(title,locale),sheets.properties(sheetId,title,index)')}`);
  const list = (m.sheets || []).map((s) => s.properties).sort((a, b) => a.index - b.index);
  return { title: m.properties?.title || '', semi: semiOf(m.properties?.locale), tabs: list };
}

// ---------- Base: lo último que se sabe de Google ----------
function loadBase(id) { try { return JSON.parse(localStorage.getItem(BASE_KEY(id)) || 'null'); } catch { return null; } }
function saveBase(id, b) { try { localStorage.setItem(BASE_KEY(id), JSON.stringify(b)); } catch (e) { console.warn('Planillas: no se pudo guardar la base de Google', e); } }
export function forget(id) { try { localStorage.removeItem(BASE_KEY(id)); } catch { /* nada */ } }
// Base de la 22a (sin formato) o nueva: completa
function fillBase(b) {
  b.st = b.st || {}; b.mg = b.mg || []; b.cw = b.cw || {}; b.rh = b.rh || {}; b.ops = b.ops || []; b.v = b.v || 0;
  return b;
}
const baseOf = (d) => ({ cells: d.cells, semi: d.semi, fmt: 1, st: d.st, mg: d.mg, cw: d.cw, rh: d.rh, rc: d.rc, cc: d.cc, ops: [], v: 0 });

const sizeFor = (...objs) => {
  let mr = 0; let mc = 0;
  for (const o of objs) for (const k of Object.keys(o || {})) { const p = parseRef(k); if (p) { if (p.r + 1 > mr) mr = p.r + 1; if (p.c + 1 > mc) mc = p.c + 1; } }
  return { mr, mc };
};

// Hoja elegida → planilla nueva de la app (sin guardar: la guarda main.js). id = el de la planilla nueva.
export async function fetchNew(pickedId, fileId) {
  const m = await meta(pickedId);
  const first = m.tabs[0];
  if (!first) throw new GError('La hoja de Google no tiene pestañas');
  const g = { id: pickedId, sid: first.sheetId, tab: first.title };
  const d = await readSheet(g);
  g.sid = d.sid; g.tab = d.tab;
  saveBase(fileId, baseOf(d));
  const { mr, mc } = sizeFor(d.cells, d.st);
  return { name: d.title || m.title || 'Hoja de Google', cells: d.cells, styles: { ...d.st }, merges: [...d.mg], colW: { ...d.cw }, rowH: { ...d.rh }, rows: mr, cols: mc, g, tabs: m.tabs.length };
}

// ---------- Seguir la hoja abierta ----------
export function watch(id) {
  if (watching === id) return;
  watching = id || null;
  clearTimeout(timer);
  if (watching) { state = { st: 'sync', msg: '', at: 0 }; schedule(0); }
}
function schedule(ms) {
  clearTimeout(timer);
  if (!watching) return;
  timer = setTimeout(tick, ms);
}
function tick() {
  if (!watching) return;
  if (document.hidden) return; // vuelve con visibilitychange
  chain = chain.then(() => syncOnce(watching)).catch(() => {}).then(() => schedule(POLL_MS));
}
export function syncNow() { if (watching) { clearTimeout(timer); tick(); } return chain; }

// main.js guardó la planilla: lo cambiado acá se manda a Google (un rato después, todo junto)
export function localSaved(file) {
  if (!file || !file.g || file.id !== watching) return;
  sendSoon(file.id);
}
function sendSoon(id) {
  clearTimeout(sendTimer);
  sendTimer = setTimeout(() => { chain = chain.then(() => push(id)).catch(() => {}); }, SEND_MS);
}

// ---------- Insertar / borrar filas y columnas (22b) ----------
// main.js avisa antes de cambiar la planilla (hold) y, cuando ya la guardó, qué hizo (structural): la base se corre
// igual que la planilla y la operación queda para mandar. Mientras tanto no se manda ni se toma nada de Google (la
// planilla guardada y la base no coinciden). Por las dudas, la espera vence a los 10 s.
const holds = new Map();
const held = (id) => { const t = holds.get(id); if (t && Date.now() - t > 10000) holds.delete(id); return holds.has(id); };
export function holdOn(id) { holds.set(id, Date.now()); }
export function holdOff(id) { holds.delete(id); }
// Corre la base: axis 'r' (filas) o 'c' (columnas), delta +1 (insertar antes de «at») o -1 (borrar «at»)
export function shiftBase(b, { axis, at, delta }) {
  const move = (x) => (delta < 0 && x === at ? null : (delta > 0 ? x >= at : x > at) ? x + delta : x);
  const byCell = (obj) => {
    const out = {};
    for (const [k, v] of Object.entries(obj || {})) {
      const p = parseRef(k); if (!p) continue;
      const x = move(axis === 'r' ? p.r : p.c); if (x == null) continue;
      out[axis === 'r' ? ref(x, p.c) : ref(p.r, x)] = v;
    }
    return out;
  };
  const byIndex = (obj) => { const out = {}; for (const [k, v] of Object.entries(obj || {})) { const x = move(+k); if (x != null) out[x] = v; } return out; };
  b.cells = byCell(b.cells);
  for (const [k, v] of Object.entries(b.cells)) if (isFormula(v)) b.cells[k] = shiftRefs(v, axis, at, delta);
  b.st = byCell(b.st);
  if (axis === 'r') b.rh = byIndex(b.rh); else b.cw = byIndex(b.cw);
  const k1 = axis === 'r' ? 'r1' : 'c1'; const k2 = axis === 'r' ? 'r2' : 'c2';
  const out = [];
  for (const x of b.mg || []) {
    const M = parseRange(x); if (!M) continue;
    let a = M[k1]; let z = M[k2];
    if (delta > 0) { if (at <= a) { a++; z++; } else if (at <= z) z++; } else if (at < a) { a--; z--; } else if (at <= z) z--;
    const N = { ...M, [k1]: a, [k2]: z };
    if (a <= z && (N.r2 > N.r1 || N.c2 > N.c1)) out.push(rangeName(N));
  }
  b.mg = mgList(out);
  return b;
}
export function structural(id, op) {
  holds.delete(id);
  const b = loadBase(id);
  if (!b) return;
  fillBase(b);
  shiftBase(b, op);
  b.ops.push({ axis: op.axis, at: op.at, delta: op.delta > 0 ? 1 : -1 });
  b.v++;
  saveBase(id, b);
  if (id === watching) sendSoon(id);
}

// ---------- Mandar a Google lo de acá ----------
// Operaciones pendientes → pedidos de Google (insertar deja la fila/columna nueva en blanco y de tamaño normal, como
// en la app; Google le copiaría el formato de la de al lado). Fuera de la pestaña de Google no hay nada que correr.
function opRequests(sid, ops, size) {
  const reqs = [];
  for (const o of ops) {
    const rows = o.axis === 'r'; const dim = rows ? 'ROWS' : 'COLUMNS'; const n = rows ? size.rc : size.cc;
    if (o.delta > 0) {
      if (o.at > n) continue;
      reqs.push({ insertDimension: { range: { sheetId: sid, dimension: dim, startIndex: o.at, endIndex: o.at + 1 }, inheritFromBefore: o.at > 0 } });
      const R = rows ? { sheetId: sid, startRowIndex: o.at, endRowIndex: o.at + 1 } : { sheetId: sid, startColumnIndex: o.at, endColumnIndex: o.at + 1 };
      reqs.push({ updateCells: { range: R, fields: 'userEnteredFormat' } });
      reqs.push({ updateDimensionProperties: { range: { sheetId: sid, dimension: dim, startIndex: o.at, endIndex: o.at + 1 }, properties: { pixelSize: rows ? G_ROW : G_COL }, fields: 'pixelSize' } });
      if (rows) size.rc++; else size.cc++;
    } else {
      if (o.at >= n || n <= 1) continue;
      reqs.push({ deleteDimension: { range: { sheetId: sid, dimension: dim, startIndex: o.at, endIndex: o.at + 1 } } });
      if (rows) size.rc--; else size.cc--;
    }
  }
  return reqs;
}
async function push(id) {
  if (held(id)) { sendSoon(id); return 0; }
  const v0 = (loadBase(id) || {}).v || 0;
  const f = await getFile(id);
  const b0 = loadBase(id);
  if (!f || !f.g || !b0) return 0;
  if ((b0.v || 0) !== v0 || held(id)) { sendSoon(id); return 0; } // insertaron o borraron mientras tanto: de nuevo
  const b = fillBase(b0);
  const sid = f.g.sid;
  const size = { rc: b.rc || 0, cc: b.cc || 0 };
  const known = b.rc > 0 && b.cc > 0;
  const ops = b.ops.slice();
  const reqs = known ? opRequests(sid, ops, size) : [];
  // Valores
  const cells = f.cells || {};
  const data = []; const sent = {};
  for (const k of new Set([...Object.keys(cells), ...Object.keys(b.cells)])) {
    const here = cells[k] == null ? '' : String(cells[k]);
    const was = b.cells[k] == null ? '' : String(b.cells[k]);
    if (here === was || !parseRef(k)) continue;
    data.push({ range: `${quote(f.g.tab)}!${k}`, values: [[toCell(here, b.semi)]] });
    sent[k] = here;
  }
  // Formato por celda (solo los campos que cambiaron)
  const fmt = []; const sentSt = {};
  const styles = f.styles || {};
  for (const k of new Set([...Object.keys(styles), ...Object.keys(b.st)])) {
    const p = parseRef(k); if (!p) continue;
    const now = canon(styles[k]); const was = b.st[k] || null;
    if (sameJ(now, was)) continue;
    const pt = fmtPatch(was, now);
    if (!pt) continue;
    fmt.push({ updateCells: { start: { sheetId: sid, rowIndex: p.r, columnIndex: p.c }, rows: [{ values: [{ userEnteredFormat: pt.userEnteredFormat }] }], fields: pt.fields } });
    sentSt[k] = now;
  }
  // Combinadas
  const mgNow = mgList(f.merges); const mgWas = b.mg;
  const unmerge = mgWas.filter((x) => !mgNow.includes(x)); const merge = mgNow.filter((x) => !mgWas.includes(x));
  const mreq = [
    ...unmerge.map((x) => ({ unmergeCells: { range: gridRange(sid, parseRange(x)) } })),
    ...merge.map((x) => ({ mergeCells: { range: gridRange(sid, parseRange(x)), mergeType: 'MERGE_ALL' } })),
  ];
  // Anchos y altos
  const dreq = []; const sentCw = {}; const sentRh = {};
  const dims = (here, was, rows, out) => {
    for (const k of new Set([...Object.keys(here || {}), ...Object.keys(was)])) {
      const i = +k; if (!(i >= 0)) continue;
      const norm = rows ? normH : normW;
      const h = here && here[k] != null ? norm(here[k]) : null; const w = was[k] != null ? +was[k] : null;
      if (h === w) continue;
      const px = h == null ? (rows ? G_ROW : G_COL) : rows ? pxFromH(h) : pxFromW(h);
      if (h != null && px === (rows ? G_ROW : G_COL) && w == null) continue; // el tamaño normal de Google
      dreq.push({ updateDimensionProperties: { range: { sheetId: sid, dimension: rows ? 'ROWS' : 'COLUMNS', startIndex: i, endIndex: i + 1 }, properties: { pixelSize: px }, fields: 'pixelSize' } });
      out[k] = px === (rows ? G_ROW : G_COL) ? null : h;
    }
  };
  dims(f.colW, b.cw, false, sentCw);
  dims(f.rowH, b.rh, true, sentRh);
  if (!reqs.length && !data.length && !fmt.length && !mreq.length && !dreq.length) {
    if (ops.length) { const nb = fillBase(loadBase(id) || b); nb.ops.splice(0, ops.length); saveBase(id, nb); }
    return 0;
  }
  // La pestaña de Google crece si hace falta (escribir fuera de ella da error)
  if (known) {
    let nr = 0; let nc = 0;
    const see = (r, c) => { if (r + 1 > nr) nr = r + 1; if (c + 1 > nc) nc = c + 1; };
    for (const k of [...Object.keys(sent), ...Object.keys(sentSt)]) { const p = parseRef(k); if (p) see(p.r, p.c); }
    for (const x of merge) { const R = parseRange(x); see(R.r2, R.c2); }
    for (const k of Object.keys(sentCw)) see(0, +k);
    for (const k of Object.keys(sentRh)) see(+k, 0);
    if (nr > size.rc) { reqs.push({ appendDimension: { sheetId: sid, dimension: 'ROWS', length: nr - size.rc } }); size.rc = nr; }
    if (nc > size.cc) { reqs.push({ appendDimension: { sheetId: sid, dimension: 'COLUMNS', length: nc - size.cc } }); size.cc = nc; }
  }
  const all = [...reqs, ...mreq, ...dreq, ...fmt];
  setState('sync');
  try {
    for (let i = 0; i < all.length; i += 500) {
      await api(`${encodeURIComponent(f.g.id)}:batchUpdate`, { method: 'POST', body: JSON.stringify({ requests: all.slice(i, i + 500) }) });
    }
    for (let i = 0; i < data.length; i += 400) {
      await api(`${encodeURIComponent(f.g.id)}/values:batchUpdate`, { method: 'POST', body: JSON.stringify({ valueInputOption: 'USER_ENTERED', data: data.slice(i, i + 400) }) });
    }
  } catch (e) {
    if (e.range) return 0; // la pestaña cambió de nombre: en la próxima lectura se toma el nombre nuevo y se reintenta
    if (!e.offline && !e.auth && ops.length) {
      // Google no aceptó insertar/borrar: se deja de lado (la próxima lectura pone todo como está en Google)
      const nb = fillBase(loadBase(id) || b); nb.ops.splice(0, ops.length); saveBase(id, nb);
    }
    fail(e);
    throw e;
  }
  const nb = fillBase(loadBase(id) || b);
  if (ops.length) nb.ops.splice(0, ops.length);
  nb.rc = size.rc; nb.cc = size.cc;
  if ((nb.v || 0) === v0) { // si en el medio insertaron o borraron, lo mandado se compara de nuevo en la próxima vuelta
    for (const [k, v] of Object.entries(sent)) { if (v === '') delete nb.cells[k]; else nb.cells[k] = v; }
    for (const [k, v] of Object.entries(sentSt)) { if (v) nb.st[k] = v; else delete nb.st[k]; }
    if (mreq.length) nb.mg = mgNow;
    for (const [k, v] of Object.entries(sentCw)) { if (v == null) delete nb.cw[k]; else nb.cw[k] = v; }
    for (const [k, v] of Object.entries(sentRh)) { if (v == null) delete nb.rh[k]; else nb.rh[k] = v; }
  }
  saveBase(id, nb);
  setState('ok');
  return data.length + fmt.length + mreq.length + dreq.length + ops.length;
}
function fail(e) {
  if (e.auth) setState('auth', e.message);
  else if (e.offline) setState('offline', e.message);
  else setState('error', e.message || String(e));
}

// Tres versiones de algo (lo de Google, la base y lo de acá): si cambió en Google y acá no, se toma lo de Google;
// cambiado de los dos lados, queda lo de acá (se manda en la próxima vuelta). Devuelve si hay que tomar lo de allá.
const takeThere = (there, was, here) => !sameJ(there, was) && sameJ(here, was);

// Una vuelta: mandar lo de acá, leer Google y traer lo que cambió allá (salvo lo que se está mandando)
async function syncOnce(id) {
  if (!tokenOk()) { setState('auth', 'Para seguir con la hoja de Google, tocá «Reconectar»'); return; }
  if (H) await H.flush();
  clearTimeout(sendTimer);
  let pushErr = null;
  try { await push(id); } catch (e) { if (e.offline || e.auth) return; pushErr = e; }
  const f = await getFile(id);
  if (!f || !f.g || watching !== id) return;
  const v0 = (loadBase(id) || {}).v || 0;
  let d;
  try {
    setState('sync');
    d = await readSheet(f.g);
  } catch (e) { fail(e); return; }
  if (watching !== id) return;
  const b = fillBase(loadBase(id) || { cells: {}, semi: d.semi });
  // Insertaron o borraron mientras se leía, o hay algo de eso sin mandar: lo leído ya no corresponde (próxima vuelta)
  if (held(id) || b.v !== v0 || b.ops.length) return;
  const firstFmt = b.fmt !== 1; // base de la v0.0.32: el formato de Google llega por primera vez (no se cuenta)
  b.semi = d.semi; b.fmt = 1; b.rc = d.rc; b.cc = d.cc;
  const f2 = await getFile(id);
  if (!f2) return;
  if (held(id) || (loadBase(id) || {}).v !== v0) return;
  const skip = new Set((H && H.busy()) || []); // la celda que se está escribiendo: lo de Google, en la próxima vuelta
  const cells = { ...(f2.cells || {}) };
  const changed = [];
  for (const k of new Set([...Object.keys(d.cells), ...Object.keys(b.cells)])) {
    const there = d.cells[k] ?? ''; const was = b.cells[k] ?? '';
    if (there === was || skip.has(k)) continue;
    const here = cells[k] == null ? '' : String(cells[k]);
    if (here !== was && here !== there) { if (there === '') delete b.cells[k]; else b.cells[k] = there; continue; } // cambiado de los dos lados: queda lo de acá (se manda en la próxima vuelta)
    if (there === '') delete cells[k]; else cells[k] = there;
    if (there === '') delete b.cells[k]; else b.cells[k] = there;
    if (here !== there) changed.push(k);
  }
  // Formato: lo que maneja la app se toma de Google; lo demás del estilo de acá (formato de número…) queda
  const styles = { ...(f2.styles || {}) };
  let nFmt = 0;
  for (const k of new Set([...Object.keys(d.st), ...Object.keys(b.st)])) {
    const there = d.st[k] || null; const was = b.st[k] || null;
    if (sameJ(there, was)) continue;
    const here = canon(styles[k]);
    if (takeThere(there, was, here)) {
      const rest = {};
      for (const [x, y] of Object.entries(styles[k] || {})) if (!FKEYS.includes(x)) rest[x] = y;
      const nst = { ...rest, ...(there || {}) };
      if (Object.keys(nst).length) styles[k] = nst; else delete styles[k];
      nFmt++;
    }
    if (there) b.st[k] = there; else delete b.st[k];
  }
  let merges = f2.merges;
  if (!sameJ(d.mg, b.mg)) {
    if (takeThere(d.mg, b.mg, mgList(f2.merges))) { merges = [...d.mg]; nFmt++; }
    b.mg = d.mg;
  }
  const dimsIn = (there, was, here0, cnt, norm) => {
    const here = { ...(here0 || {}) };
    for (const k of new Set([...Object.keys(there), ...Object.keys(was)])) {
      const t = there[k] ?? null; const w = was[k] ?? null;
      if (t === w) continue;
      const h = norm(here[k] ?? null);
      if (takeThere(t, w, h)) { if (t == null) delete here[k]; else here[k] = t; cnt.n++; }
      if (t == null) delete was[k]; else was[k] = t;
    }
    return here;
  };
  const cnt = { n: 0 };
  const colW = dimsIn(d.cw, b.cw, f2.colW, cnt, normW);
  const rowH = dimsIn(d.rh, b.rh, f2.rowH, cnt, normH);
  nFmt += cnt.n;
  const g = f2.g;
  const tabChanged = g.tab !== d.tab || g.sid !== d.sid;
  if (changed.length || nFmt || tabChanged) {
    const { mr, mc } = sizeFor(cells, styles);
    const nf = { ...f2, cells, styles, merges, colW, rowH, rows: Math.max(f2.rows || 0, mr), cols: Math.max(f2.cols || 0, mc), g: { ...g, tab: d.tab, sid: d.sid } };
    await putFile(nf, true);
    saveBase(id, b);
    if (H) await H.reload(id, changed.length + (firstFmt ? 0 : nFmt));
  } else saveBase(id, b);
  if (pushErr) fail(pushErr); else setState('ok');
}

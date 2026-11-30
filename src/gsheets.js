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
//   las demás se ven con el resultado de Google). Formato, otras pestañas y vistas sobre la hoja: chats siguientes.
// La planilla queda guardada como las demás (IndexedDB) con f.g = { id, sid, tab, url }; no va a la nube propia.
// Lo último que se sabe de Google (la «base», para saber qué cambió de cada lado) va en localStorage.
import { Capacitor } from '@capacitor/core';
import { firebaseConfig } from './firebase-config.js';
import { getFile, putFile } from './store.js';
import { toNumber, isNum, parseRef, ref } from './refs.js';
import { isFormula, toGoogle, fromGoogle } from './formulas.js';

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

// Datos de la hoja: { title, locale, sid, tab, cells: { A1: texto } }
async function readSheet(g) {
  const fields = 'properties(title,locale),sheets(properties(sheetId,title,index),data(startRow,startColumn,rowData(values(formattedValue,userEnteredValue,effectiveFormat.numberFormat.type))))';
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
  const cells = {};
  for (const block of sh.data || []) {
    const r0 = block.startRow || 0; const c0 = block.startColumn || 0;
    (block.rowData || []).forEach((row, i) => {
      (row.values || []).forEach((v, j) => { const x = fromCell(v, semi); if (x !== '') cells[ref(r0 + i, c0 + j)] = x; });
    });
  }
  return { title: d.properties?.title || '', semi, sid: sh.properties.sheetId, tab: sh.properties.title, cells };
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

const sizeFor = (cells) => {
  let mr = 0; let mc = 0;
  for (const k of Object.keys(cells)) { const p = parseRef(k); if (p) { if (p.r + 1 > mr) mr = p.r + 1; if (p.c + 1 > mc) mc = p.c + 1; } }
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
  saveBase(fileId, { cells: d.cells, semi: d.semi });
  const { mr, mc } = sizeFor(d.cells);
  return { name: d.title || m.title || 'Hoja de Google', cells: d.cells, rows: mr, cols: mc, g, tabs: m.tabs.length };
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
  clearTimeout(sendTimer);
  sendTimer = setTimeout(() => { chain = chain.then(() => push(file.id)).catch(() => {}); }, SEND_MS);
}

// Lo de acá que difiere de la base → Google
async function push(id) {
  const f = await getFile(id);
  const b = loadBase(id);
  if (!f || !f.g || !b) return 0;
  const cells = f.cells || {};
  const keys = new Set([...Object.keys(cells), ...Object.keys(b.cells)]);
  const data = [];
  const sent = {};
  for (const k of keys) {
    const here = cells[k] == null ? '' : String(cells[k]);
    const was = b.cells[k] == null ? '' : String(b.cells[k]);
    if (here === was || !parseRef(k)) continue;
    data.push({ range: `${quote(f.g.tab)}!${k}`, values: [[toCell(here, b.semi)]] });
    sent[k] = here;
  }
  if (!data.length) return 0;
  setState('sync');
  try {
    for (let i = 0; i < data.length; i += 400) {
      await api(`${encodeURIComponent(f.g.id)}/values:batchUpdate`, { method: 'POST', body: JSON.stringify({ valueInputOption: 'USER_ENTERED', data: data.slice(i, i + 400) }) });
    }
  } catch (e) {
    if (e.range) { // la pestaña cambió de nombre: en la próxima lectura se toma el nombre nuevo y se reintenta
      return 0;
    }
    fail(e);
    throw e;
  }
  const nb = loadBase(id) || b;
  for (const [k, v] of Object.entries(sent)) { if (v === '') delete nb.cells[k]; else nb.cells[k] = v; }
  saveBase(id, nb);
  setState('ok');
  return data.length;
}
function fail(e) {
  if (e.auth) setState('auth', e.message);
  else if (e.offline) setState('offline', e.message);
  else setState('error', e.message || String(e));
}

// Una vuelta: mandar lo de acá, leer Google y traer lo que cambió allá (salvo lo que se está mandando)
async function syncOnce(id) {
  if (!tokenOk()) { setState('auth', 'Para seguir con la hoja de Google, tocá «Reconectar»'); return; }
  if (H) await H.flush();
  clearTimeout(sendTimer);
  try { await push(id); } catch { return; }
  const f = await getFile(id);
  if (!f || !f.g || watching !== id) return;
  let d;
  try {
    setState('sync');
    d = await readSheet(f.g);
  } catch (e) { fail(e); return; }
  if (watching !== id) return;
  const b = loadBase(id) || { cells: {}, semi: d.semi };
  b.semi = d.semi;
  // Lo de acá que todavía difiere de la base (escrito mientras se leía): no se toca
  const f2 = await getFile(id);
  if (!f2) return;
  const skip = new Set((H && H.busy()) || []); // la celda que se está escribiendo: lo de Google, en la próxima vuelta
  const cells = { ...(f2.cells || {}) };
  const changed = [];
  const keys = new Set([...Object.keys(d.cells), ...Object.keys(b.cells)]);
  for (const k of keys) {
    const there = d.cells[k] ?? ''; const was = b.cells[k] ?? '';
    if (there === was || skip.has(k)) continue;
    const here = cells[k] == null ? '' : String(cells[k]);
    if (here !== was && here !== there) { if (there === '') delete b.cells[k]; else b.cells[k] = there; continue; } // cambiado de los dos lados: queda lo de acá (se manda en la próxima vuelta)
    if (there === '') delete cells[k]; else cells[k] = there;
    if (there === '') delete b.cells[k]; else b.cells[k] = there;
    if (here !== there) changed.push(k);
  }
  const g = f2.g;
  const tabChanged = g.tab !== d.tab || g.sid !== d.sid;
  if (changed.length || tabChanged) {
    const { mr, mc } = sizeFor(cells);
    const nf = { ...f2, cells, rows: Math.max(f2.rows || 0, mr), cols: Math.max(f2.cols || 0, mc), g: { ...g, tab: d.tab, sid: d.sid } };
    await putFile(nf, true);
    saveBase(id, b);
    if (H) await H.reload(id, changed.length);
  } else saveBase(id, b);
  setState('ok');
}

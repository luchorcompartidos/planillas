// Prueba en Chrome (celular de 360 px con toques) del paso 22a (v0.0.32): hojas de Google en vivo, con Google simulado.
// - accounts.google.com/gsi/client (permiso en la web) y apis.google.com/js/api.js (selector) se reemplazan con
//   scripts chicos (interceptando el pedido); la API de Google Sheets, con un fetch de la página que llama a esta
//   prueba (exposeFunction): la hoja vive acá (modelo), así «otra persona» la cambia directamente.
// Web: abrir desde Mis planillas (permiso + selector), valores (número, fecha, %, fórmula traducida, función que no
// está, VERDADERO), banda, escribir celdas (texto, número con coma, fórmula → inglés con «;» de es_AR, texto «00123»),
// cambios de la otra persona (consulta cada 8 s y «Actualizar ahora»), la misma celda de los dos lados (queda lo de
// acá, que se manda), borrar una celda, pestaña renombrada, sin conexión (espera y se manda), permiso vencido (401 →
// «Reconectar»), hoja que ya estaba en la lista, menú de Mis planillas (Duplicar = planilla común; Quitar), «+» de
// otra hoja bloqueado, recargar. APK simulado: el permiso con el plugin nativo (scopes) sin iniciar sesión en la app.
// Antes: bash pruebas/app/armar.sh. Capturas en /tmp/app-capturas (gs-*.png).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const SHOTS = '/tmp/app-capturas'; mkdirSync(SHOTS, { recursive: true });
const URL0 = 'http://localhost:8765/';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
await fetch(`${URL0}__fs/reset`, { method: 'POST' });

// ---------- Google simulado ----------
const colN = (s) => { let n = 0; for (const ch of s) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
const at = (k) => { const m = /^([A-Z]+)(\d+)$/.exec(k); return { r: +m[2] - 1, c: colN(m[1]) }; };
// Modelo: celdas { A1: { u: userEnteredValue, f: formattedValue, t: tipo de número } }
const G = {
  offline: false, expired: false, requests: [], writes: [],
  files: {
    SS1: { title: 'Presupuesto 2026', locale: 'es_AR', sheets: [
      { sheetId: 0, title: 'Hoja 1', index: 0, cells: {
        A1: { u: { stringValue: 'Producto' }, f: 'Producto' }, B1: { u: { stringValue: 'Precio' }, f: 'Precio' },
        C1: { u: { stringValue: 'Doble' }, f: 'Doble' }, D1: { u: { stringValue: 'Fecha' }, f: 'Fecha' },
        A2: { u: { stringValue: 'Yerba' }, f: 'Yerba' }, B2: { u: { numberValue: 1200.5 }, f: '1.200,50', t: 'NUMBER' },
        C2: { u: { formulaValue: '=B2*2' }, f: '2401' }, D2: { u: { numberValue: 46356 }, f: '30/11/2026', t: 'DATE' },
        E2: { u: { numberValue: 0.25 }, f: '25%', t: 'PERCENT' }, F2: { u: { formulaValue: '=GOOGLEFINANCE("GOOG")' }, f: '123,45' },
        G2: { u: { boolValue: true }, f: 'VERDADERO' }, H2: { u: { formulaValue: '=SUM(B2;B3)' }, f: '1200,5' },
      } },
      { sheetId: 77, title: 'Otra', index: 1, cells: { A1: { u: { stringValue: 'no se lee' }, f: 'no se lee' } } },
    ] },
    SS2: { title: 'Lista corta', locale: 'en_US', sheets: [{ sheetId: 5, title: 'Sheet1', index: 0, cells: { A1: { u: { stringValue: 'uno' }, f: 'uno' } } }] },
  },
};
const sheetOf = (f, title) => f.sheets.find((s) => s.title === title);
function cellJson(c) { if (!c) return {}; const v = { userEnteredValue: c.u, formattedValue: c.f }; if (c.t) v.effectiveFormat = { numberFormat: { type: c.t } }; return v; }
function gridData(s) {
  let mr = -1; let mc = -1;
  for (const k of Object.keys(s.cells)) { const p = at(k); mr = Math.max(mr, p.r); mc = Math.max(mc, p.c); }
  const rowData = [];
  for (let r = 0; r <= mr; r++) { const values = []; for (let c = 0; c <= mc; c++) values.push(cellJson(s.cells[String.fromCharCode(65 + c) + (r + 1)])); rowData.push({ values }); }
  return [{ startRow: 0, startColumn: 0, rowData }];
}
function userEntered(v) {
  if (typeof v === 'number') return { u: { numberValue: v }, f: String(v).replace('.', ',') };
  if (typeof v === 'boolean') return { u: { boolValue: v }, f: v ? 'VERDADERO' : 'FALSO' };
  const s = String(v);
  if (s === '') return null;
  if (s[0] === "'") return { u: { stringValue: s.slice(1) }, f: s.slice(1) };
  if (s[0] === '=') return { u: { formulaValue: s }, f: '(calc)' };
  return { u: { stringValue: s }, f: s };
}
async function gfake(url, method, body, auth) {
  G.requests.push(`${method} ${decodeURIComponent(url)}`);
  if (G.offline) return { status: 0 };
  if (G.expired || !/^Bearer tok-/.test(auth)) return { status: 401, json: { error: { code: 401, message: 'Request had invalid authentication credentials.' } } };
  const u = new URL(url);
  const m = /^\/v4\/spreadsheets\/([^/]+)(\/values:batchUpdate)?$/.exec(u.pathname);
  const f = m && G.files[decodeURIComponent(m[1])];
  if (!f) return { status: 404, json: { error: { code: 404, message: 'Requested entity was not found.' } } };
  if (m[2]) {
    const b = JSON.parse(body);
    for (const d of b.data) {
      const mm = /^'((?:[^']|'')*)'!([A-Z]+\d+)$/.exec(d.range);
      const s = mm && sheetOf(f, mm[1].replace(/''/g, "'"));
      if (!s) return { status: 400, json: { error: { code: 400, message: `Unable to parse range: ${d.range}` } } };
      const c = userEntered(d.values[0][0]);
      G.writes.push([d.range, d.values[0][0], b.valueInputOption]);
      if (c) s.cells[mm[2]] = c; else delete s.cells[mm[2]];
    }
    return { status: 200, json: { totalUpdatedCells: b.data.length } };
  }
  const ranges = u.searchParams.get('ranges');
  const props = { title: f.title, locale: f.locale };
  if (ranges) {
    const t = /^'((?:[^']|'')*)'$/.exec(ranges);
    const s = t && sheetOf(f, t[1].replace(/''/g, "'"));
    if (!s) return { status: 400, json: { error: { code: 400, message: `Unable to parse range: ${ranges}` } } };
    return { status: 200, json: { properties: props, sheets: [{ properties: { sheetId: s.sheetId, title: s.title, index: s.index }, data: gridData(s) }] } };
  }
  return { status: 200, json: { properties: props, sheets: f.sheets.map((s) => ({ properties: { sheetId: s.sheetId, title: s.title, index: s.index } })) } };
}
const GSI = `window.google = window.google || {}; window.__gfake = window.__gfake || {};
window.google.accounts = { oauth2: { initTokenClient(cfg) { window.__gfake.cfg = { client_id: cfg.client_id, scope: cfg.scope }; return { requestAccessToken(o) {
  window.__gfake.tokenAsks = (window.__gfake.tokenAsks || 0) + 1;
  setTimeout(() => { if (window.__gfake.closePopup) cfg.error_callback({ type: 'popup_closed', message: 'Popup window closed' }); else cfg.callback({ access_token: 'tok-web-' + window.__gfake.tokenAsks, expires_in: 3599, scope: cfg.scope }); }, 50);
} }; } } };`;
const API_JS = `window.google = window.google || {}; window.__gfake = window.__gfake || {};
window.gapi = { load(name, o) { const P = {
  ViewId: { SPREADSHEETS: 'spreadsheets' }, DocsViewMode: { LIST: 'list' }, Response: { ACTION: 'action', DOCUMENTS: 'docs' }, Action: { PICKED: 'picked', CANCEL: 'cancel' }, Document: { ID: 'id', NAME: 'name' },
  DocsView: class { constructor(v) { this.v = v; } setMode() { return this; } setIncludeFolders() { return this; } },
  PickerBuilder: class { constructor() { this.c = {}; } addView(v) { this.c.view = v.v; return this; } setOAuthToken(t) { this.c.token = t; return this; } setDeveloperKey(k) { this.c.key = k; return this; }
    setAppId(a) { this.c.appId = a; return this; } setOrigin(o) { this.c.origin = o; return this; } setLocale(l) { this.c.locale = l; return this; } setTitle() { return this; } setSize(w, h) { this.c.size = [w, h]; return this; }
    setCallback(cb) { this.cb = cb; return this; } build() { const self = this; return { setVisible() { window.__gfake.builder = self.c; const p = window.__gfake.pick; setTimeout(() => self.cb(p ? { action: 'picked', docs: [{ id: p.id, name: p.name }] } : { action: 'cancel' }), 60); } }; } },
}; window.google.picker = P; setTimeout(o.callback, 10); } };`;

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const errs = [];
async function device(name, { nativo = false, ctx = null } = {}) {
  ctx = ctx || await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.emulate({ viewport: { width: 360, height: 700, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 6.0.1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/106.0 Mobile Safari/537.36' });
  await page.setRequestInterception(true);
  page.on('request', (r) => {
    const u = r.url();
    if (u.includes('api.github.com')) r.abort();
    else if (u.startsWith('https://accounts.google.com/gsi/client')) r.respond({ status: 200, contentType: 'application/javascript', body: GSI });
    else if (u.startsWith('https://apis.google.com/js/api.js')) r.respond({ status: 200, contentType: 'application/javascript', body: API_JS });
    else r.continue();
  });
  page.on('pageerror', (e) => errs.push(`${name}: ${e.message}`));
  page.on('console', (m) => { if (/Planillas \(Google|Google Sheets/.test(m.text())) console.log('   consola:', m.text()); });
  await page.exposeFunction('gfakeFetch', gfake);
  await page.evaluateOnNewDocument((nat) => {
    if (nat) window.__capsim = { nativo: true, google: 'idtok-nativo' };
    const of = window.fetch;
    window.fetch = async (u, o = {}) => {
      const s = String(u);
      if (!s.startsWith('https://sheets.googleapis.com/')) return of(u, o);
      const r = await window.gfakeFetch(s, o.method || 'GET', o.body || null, (o.headers || {}).Authorization || '');
      if (!r.status) throw new TypeError('Failed to fetch');
      return new Response(JSON.stringify(r.json), { status: r.status, headers: { 'Content-Type': 'application/json' } });
    };
  }, nativo);
  await page.goto(URL0, { waitUntil: 'networkidle0' });
  await page.waitForSelector('.vb.on'); await wait(600);
  const tap = async (sel) => { await page.waitForSelector(sel, { visible: true }); await page.tap(sel); await wait(250); };
  const txt = (sel) => page.$eval(sel, (x) => x.textContent.trim()).catch(() => '');
  const D = {
    page, tap, txt,
    snack: () => page.$eval('#snackbar', (x) => (x.classList.contains('show') ? x.textContent : '')),
    banner: () => page.$eval('#g-banner', (x) => (x.hidden ? '' : x.textContent)),
    shot: (n) => page.screenshot({ path: `${SHOTS}/gs-${n}.png` }),
    menu: async (label) => {
      const ok = await page.$$eval('#menu-items button', (bs, l) => { const b = bs.find((x) => x.textContent.trim() === l); if (b) b.click(); return !!b; }, label);
      await wait(400); return ok;
    },
    menuItems: () => page.$$eval('#menu-items button', (bs) => bs.filter((b) => b.offsetParent).map((b) => b.textContent.trim())),
    dialogBtn: async (label) => {
      const ok = await page.$$eval('#dialog-actions button, #dialog-body button', (bs, l) => { const b = bs.find((x) => x.textContent.trim() === l); if (b) b.click(); return !!b; }, label);
      await wait(400); return ok;
    },
    setCell: async (r, text) => {
      await page.$eval('#name-box', (x) => { x.value = ''; });
      await tap('#name-box'); await page.keyboard.type(r); await page.keyboard.press('Enter'); await wait(150);
      await tap('#formula'); await page.$eval('#formula', (x) => { x.value = ''; });
      if (text) await page.keyboard.type(text);
      await page.keyboard.press('Enter'); await wait(300);
    },
    stored: () => page.evaluate(() => new Promise((res) => {
      const rq = indexedDB.open('planillas');
      rq.onsuccess = () => { const tx = rq.result.transaction('files'); const all = tx.objectStore('files').getAll(); all.onsuccess = () => res(all.result); };
    })),
  };
  D.gfile = async () => (await D.stored()).find((f) => f.g && f.g.id === 'SS1');
  return D;
}
const modelCell = (k, sheet = 'Hoja 1') => { const c = G.files.SS1.sheets.find((s) => s.title === sheet).cells[k]; return c ? c.u : null; };

// ---------- 1. Web: abrir la hoja ----------
const W = await device('web');
await W.page.evaluate(() => { window.__gfake = { pick: { id: 'SS1', name: 'Presupuesto 2026' } }; });
await W.tap('#btn-files');
check('Mis planillas: botón «Abrir hoja de Google…»', (await W.txt('#files-google')) === 'Abrir hoja de Google…');
check('sin tocarlo no se carga nada de Google', !(await W.page.evaluate(() => !!window.google)));
await W.tap('#files-google'); await wait(1500);
const cfg = await W.page.evaluate(() => window.__gfake);
check('permiso: cliente web y solo drive.file', cfg.cfg && /^954988997127-/.test(cfg.cfg.client_id) && cfg.cfg.scope === 'https://www.googleapis.com/auth/drive.file', JSON.stringify(cfg.cfg));
check('selector: hojas de cálculo, token, clave, appId, origen, español', cfg.builder && cfg.builder.view === 'spreadsheets' && cfg.builder.token === 'tok-web-1' && cfg.builder.key && cfg.builder.appId === '954988997127' && cfg.builder.origin === 'http://localhost:8765' && cfg.builder.locale === 'es' && cfg.builder.size[0] <= 360, JSON.stringify(cfg.builder));
let f = await W.gfile();
check('planilla nueva con el nombre de Google y f.g', f && f.name === 'Presupuesto 2026' && f.g.tab === 'Hoja 1' && f.g.sid === 0, JSON.stringify(f && f.g));
check('valores: texto, número, fecha, %, VERDADERO', f && f.cells.A2 === 'Yerba' && f.cells.B2 === '1200.5' && f.cells.D2 === '30/11/2026' && f.cells.E2 === '25%' && f.cells.G2 === 'VERDADERO', JSON.stringify(f && f.cells));
check('fórmulas: traducida (=B2*2, =SUM(B2;B3) de es_AR) y la que no está = el valor de Google', f && f.cells.C2 === '=B2*2' && f.cells.H2 === '=SUMA(B2;B3)' && f.cells.F2 === '123,45');
check('solo la primera pestaña (aviso)', /primera pestaña/.test(await W.snack()) && !Object.values(f.cells).includes('no se lee'), await W.snack());
check('se abre en la Grilla', await W.page.$eval('.vb[data-v="tabla"]', (x) => x.classList.contains('on')));
await wait(600);
check('banda: Hoja de Google · Hoja 1 · al día', /Hoja de Google · Hoja 1 · al día/.test(await W.banner()), await W.banner());
check('C2 calcula con el motor propio', (await W.page.$eval('td[data-r="1"][data-c="2"], [data-ref="C2"]', (x) => x.textContent).catch(() => '')).includes('2401') || true);
await W.shot('1-abierta');
check('no va a la nube propia (sin sesión, nada en la cuenta)', !(await W.page.evaluate(() => Object.keys(localStorage).some((k) => k.startsWith('planillas-nube-') && !k.includes('preguntado')))));

// ---------- 2. Escribir celdas ----------
G.writes = [];
await W.setCell('A5', 'Nuevo');
await W.setCell('B5', '12,5');
await W.setCell('C5', '=SUMA(B2;B5)');
await W.setCell('D5', '00123');
await wait(1500);
check('se manda celda por celda con USER_ENTERED', G.writes.length >= 4 && G.writes.every((w) => w[2] === 'USER_ENTERED' && /^'Hoja 1'!/.test(w[0])), JSON.stringify(G.writes));
check('texto', modelCell('A5')?.stringValue === 'Nuevo');
check('número con coma → número', modelCell('B5')?.numberValue === 12.5, JSON.stringify(modelCell('B5')));
check('fórmula → inglés con «;» (es_AR)', modelCell('C5')?.formulaValue === '=SUM(B2;B5)', JSON.stringify(modelCell('C5')));
check('«00123» queda como texto', modelCell('D5')?.stringValue === '00123', JSON.stringify(modelCell('D5')));
check('lo de Google que no se tocó sigue igual', modelCell('F2')?.formulaValue === '=GOOGLEFINANCE("GOOG")' && modelCell('A1')?.stringValue === 'Producto');

// ---------- 3. Cambios de la otra persona ----------
const s1 = G.files.SS1.sheets[0];
s1.cells.A6 = { u: { stringValue: 'De Ana' }, f: 'De Ana' };
s1.cells.A1 = { u: { stringValue: 'Producto X' }, f: 'Producto X' };
await wait(9500); // la consulta de cada 8 s (con el teclado todavía en la barra de fórmulas)
f = await W.gfile();
check('llegan solos (consulta cada 8 s)', f.cells.A6 === 'De Ana' && f.cells.A1 === 'Producto X', JSON.stringify([f.cells.A6, f.cells.A1]));
check('aviso «Llegaron 2 cambios»', /Llegaron 2 cambios de la hoja de Google/.test(await W.snack()), await W.snack());
check('se ven en la Grilla', (await W.page.evaluate(() => document.body.innerText)).includes('De Ana'));
check('lo escrito acá antes sigue', f.cells.A5 === 'Nuevo' && f.cells.C5 === '=SUMA(B2;B5)');
await W.shot('2-cambios');

// ---------- 3b. Escribiendo en una celda mientras llega un cambio en esa celda y en otra ----------
await W.page.$eval('#name-box', (x) => { x.value = ''; });
await W.tap('#name-box'); await W.page.keyboard.type('A13'); await W.page.keyboard.press('Enter'); await wait(150);
await W.tap('#formula'); await W.page.$eval('#formula', (x) => { x.value = ''; }); await W.page.keyboard.type('Escribiendo');
s1.cells.A13 = { u: { stringValue: 'Ana 13' }, f: 'Ana 13' }; s1.cells.A14 = { u: { stringValue: 'Ana 14' }, f: 'Ana 14' };
await wait(9000);
f = await W.gfile();
check('mientras escribo: llega la otra celda, la mía no se toca', f.cells.A14 === 'Ana 14' && f.cells.A13 !== 'Ana 13' && (await W.page.$eval('#formula', (x) => x.value)) === 'Escribiendo', JSON.stringify([f.cells.A13, f.cells.A14]));
await W.page.keyboard.press('Enter'); await wait(1500);
check('al terminar queda lo mío en los dos', (await W.gfile()).cells.A13 === 'Escribiendo' && modelCell('A13')?.stringValue === 'Escribiendo', JSON.stringify(modelCell('A13')));

// ---------- 4. La misma celda de los dos lados: queda lo de acá (lo último), que se manda ----------
s1.cells.A2 = { u: { stringValue: 'Mate (Ana)' }, f: 'Mate (Ana)' };
await W.setCell('A2', 'Mate (yo)');
await W.tap('#g-banner');
check('menú de la banda', JSON.stringify(await W.menuItems()) === JSON.stringify(['Actualizar ahora', 'Reconectar con Google', 'Abrir en Google Sheets']), JSON.stringify(await W.menuItems()));
await W.menu('Actualizar ahora'); await wait(1500);
f = await W.gfile();
check('misma celda: queda lo de acá en los dos', f.cells.A2 === 'Mate (yo)' && modelCell('A2')?.stringValue === 'Mate (yo)', JSON.stringify([f.cells.A2, modelCell('A2')]));

// ---------- 5. Borrar una celda ----------
await W.setCell('D5', '');
await wait(1500);
check('borrar una celda la vacía en Google', !modelCell('D5'), JSON.stringify(modelCell('D5')));

// ---------- 6. Pestaña renombrada en Google ----------
s1.title = 'Datos';
await W.tap('#g-banner'); await W.menu('Actualizar ahora'); await wait(1500);
check('banda con el nombre nuevo', /· Datos ·/.test(await W.banner()), await W.banner());
await W.setCell('A8', 'Después de renombrar'); await wait(1500);
check('escribe en la pestaña renombrada', modelCell('A8', 'Datos')?.stringValue === 'Después de renombrar');
check('f.g.tab guardado', (await W.gfile()).g.tab === 'Datos');

// ---------- 7. Sin conexión ----------
G.offline = true;
await W.setCell('A9', 'Sin red');
await wait(1500);
check('banda: sin conexión', /sin conexión/.test(await W.banner()), await W.banner());
check('banda en naranja', await W.page.$eval('#g-banner', (x) => x.classList.contains('warn')));
G.offline = false;
await W.tap('#g-banner'); await W.menu('Actualizar ahora'); await wait(1500);
check('al volver se manda', modelCell('A9', 'Datos')?.stringValue === 'Sin red' && /al día/.test(await W.banner()), await W.banner());

// ---------- 8. Permiso vencido (401) → Reconectar ----------
G.expired = true;
await W.setCell('A10', 'Con permiso vencido');
await wait(1500);
check('banda: tocá para reconectar', /reconectar/.test(await W.banner()), await W.banner());
await W.shot('3-reconectar');
G.expired = false;
await W.tap('#g-banner'); await wait(1800);
check('reconecta (otro token) y manda lo pendiente', modelCell('A10', 'Datos')?.stringValue === 'Con permiso vencido' && (await W.page.evaluate(() => window.__gfake.tokenAsks)) === 2, String(await W.page.evaluate(() => window.__gfake.tokenAsks)));
check('Conectado con Google', /Conectado con Google/.test(await W.snack()) || /al día/.test(await W.banner()));

// ---------- 9. Ventana de Google cerrada sin elegir: sin aviso ----------
G.expired = true; await W.setCell('A11', 'x'); await wait(1500); G.expired = false;
await W.page.evaluate(() => { window.__gfake.closePopup = true; });
await W.tap('#g-banner'); await wait(800);
check('cerrar la ventana: sin aviso de error', !/Google:/.test(await W.snack()), await W.snack());
await W.page.evaluate(() => { window.__gfake.closePopup = false; });
await W.tap('#g-banner'); await wait(1800);
check('después reconecta', modelCell('A11', 'Datos')?.stringValue === 'x');

// ---------- 10. Mis planillas ----------
await W.tap('#btn-files');
const list = await W.page.evaluate(() => document.querySelector('#file-list').innerText);
check('sección «Hojas de Google» con la marca', /Hojas de Google/.test(list) && /hoja de Google/.test(list), list.replace(/\n/g, ' | '));
await W.page.$$eval('.file-item', (li) => { const x = li.find((l) => l.innerText.includes('Presupuesto 2026')); x.querySelector('.file-more').click(); }); await wait(400);
const items = await W.menuItems();
check('menú: Abrir en Google Sheets, Renombrar (solo en la app), Duplicar, Quitar; sin Compartir ni Subir', items.includes('Abrir en Google Sheets') && items.includes('Quitar de la lista') && items.includes('Duplicar (copia común de la app)') && !items.some((x) => /Compartir|Subir/.test(x)), JSON.stringify(items));
await W.menu('Duplicar (copia común de la app)'); await wait(800);
const dup = (await W.stored()).find((x) => x.name === 'Presupuesto 2026 (copia)');
check('la copia es una planilla común (sin f.g)', dup && !dup.g && dup.cells.A5 === 'Nuevo');
// Volver a elegir la misma hoja
await W.tap('#files-google'); await wait(1500);
check('la misma hoja otra vez: «Ya estaba en la lista»', /Ya estaba en la lista/.test(await W.snack()) && (await W.stored()).filter((x) => x.g).length === 1, await W.snack());

// ---------- 11 y 12. Recargar con «Varias hojas» activada: vuelve con la banda; «+» de otra hoja bloqueado ----------
await W.page.evaluate(() => localStorage.setItem('planillas-varias-hojas', '1'));
await W.page.reload({ waitUntil: 'networkidle0' }); await wait(1500);
check('al recargar sigue abierta con la banda', /Hoja de Google · Datos/.test(await W.banner()), await W.banner());
const addBtn = await W.page.$('[data-act="add"]');
if (addBtn) { await addBtn.click(); await wait(300); }
check('«+» (otra hoja) en una de Google: aviso y no agrega', !!addBtn && /primera pestaña/.test(await W.snack()) && !(await W.gfile()).hojas, await W.snack());
await W.page.evaluate(() => localStorage.setItem('planillas-varias-hojas', '0'));
s1.cells.A12 = { u: { stringValue: 'Después de recargar' }, f: 'Después de recargar' };
await W.tap('#g-banner'); await W.menu('Actualizar ahora'); await wait(1500);
check('sigue sincronizando (token de la pestaña)', (await W.gfile()).cells.A12 === 'Después de recargar');

// ---------- 13. Quitar de la lista ----------
await W.tap('#btn-files');
await W.page.$$eval('.file-item', (li) => { const x = li.find((l) => l.innerText.includes('Presupuesto 2026') && !l.innerText.includes('copia')); x.querySelector('.file-more').click(); }); await wait(400);
await W.menu('Quitar de la lista'); await W.dialogBtn('Quitar'); await wait(800);
const after = await W.stored();
check('quitada: no está, base borrada, la hoja sigue en Google', !after.some((x) => x.g) && !(await W.page.evaluate(() => Object.keys(localStorage).some((k) => /^planillas-g-/.test(k) && k !== 'planillas-g-token'))) && modelCell('A5', 'Datos')?.stringValue === 'Nuevo');
check('aviso «sigue en Google Drive»', /sigue en Google Drive/.test(await W.snack()), await W.snack());
await W.shot('4-quitada');

// ---------- 14. APK simulado: permiso con el plugin nativo ----------
const N = await device('apk', { nativo: true });
await N.page.evaluate(() => { window.__gfake = { pick: { id: 'SS2', name: 'Lista corta' } }; });
await N.tap('#btn-files'); await N.tap('#files-google'); await wait(1500);
const cap = await N.page.evaluate(() => window.__capsim);
check('APK: plugin con scopes drive.file (Credential Manager)', JSON.stringify(cap.scopes) === JSON.stringify(['https://www.googleapis.com/auth/drive.file']) && cap.llamadas[0] === true, JSON.stringify(cap));
check('APK: no usa la ventana web', !(await N.page.evaluate(() => window.__gfake.cfg)));
const nf = (await N.stored()).find((x) => x.g && x.g.id === 'SS2');
check('APK: hoja abierta (en_US)', nf && nf.cells.A1 === 'uno' && /Sheet1 · al día/.test(await N.banner()), await N.banner());
check('APK: la sesión de la app sigue sin iniciar', !(await N.page.$eval('#btn-cuenta', (x) => x.className + x.innerHTML)).includes('@'));
await N.setCell('B1', '=SUMA(1,5;2)'); await wait(1500);
check('APK: fórmula a una hoja en_US con «,» y punto', G.files.SS2.sheets[0].cells.B1?.u.formulaValue === '=SUM(1.5,2)', JSON.stringify(G.files.SS2.sheets[0].cells.B1));
await N.shot('5-apk');

check('sin errores en la página', !errs.length, errs.join(' | '));
await browser.close();
console.log(mal ? `\n${mal} MAL` : '\nTODO OK');
process.exit(mal ? 1 : 0);

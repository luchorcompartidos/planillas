// Prueba en Chrome del paso 22b (v0.0.33), con Google simulado (como gsheets.mjs, ahora con formato y spreadsheets:batchUpdate):
// - Formato ida y vuelta: lo de Google llega (negrita, relleno, borde, cursiva, color, alineación, ajustar, combinada,
//   ancho, alto); lo hecho en la app va solo con los campos que cambiaron (la máscara) y no toca el formato de número de
//   Google; un cambio de formato de la otra persona llega y no pisa el formato de número de la app.
// - Insertar/borrar filas y columnas: van como insertDimension/deleteDimension (la fila nueva en blanco y de alto normal),
//   sin mandar celdas corridas; Deshacer hace la operación contraria en Google; fórmulas corridas por Google iguales.
// - Escribir fuera de la pestaña de Google: la agranda antes (appendDimension).
// - Salto de línea en la celda: PC con Alt+Enter (Grilla, barra de fórmula y Ficha; Enter confirma); celular con Enter
//   (en una fórmula, Enter confirma); se ve en la Grilla y el Reporte; va a Google como texto con el salto.
// Antes: bash pruebas/app/armar.sh. Capturas en /tmp/app-capturas (g22b-*.png).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const SHOTS = '/tmp/app-capturas'; mkdirSync(SHOTS, { recursive: true });
const URL0 = 'http://localhost:8765/';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
await fetch(`${URL0}__fs/reset`, { method: 'POST' });

// ---------- Google simulado (con formato) ----------
const colN = (s) => { let n = 0; for (const ch of s) n = n * 26 + ch.charCodeAt(0) - 64; return n - 1; };
const colS = (c) => { let s = ''; c++; while (c > 0) { const m = (c - 1) % 26; s = String.fromCharCode(65 + m) + s; c = Math.floor((c - 1) / 26); } return s; };
const at = (k) => { const m = /^([A-Z]+)(\d+)$/.exec(k); return { r: +m[2] - 1, c: colN(m[1]) }; };
const key = (r, c) => colS(c) + (r + 1);
const RED = { red: 1, green: 0, blue: 0 }; const YEL = { red: 1, green: 1, blue: 0 };
// Celdas { A1: { u, f, t, fmt } }; merges: GridRange; cpx/rpx: píxeles que no son los normales
const G = {
  offline: false, requests: [], writes: [], batches: [],
  files: {
    SS1: { title: 'Formatos', locale: 'es_AR', sheets: [{ sheetId: 0, title: 'Hoja 1', index: 0, rowCount: 20, colCount: 8,
      cells: {
        A1: { u: { stringValue: 'Producto' }, f: 'Producto', fmt: { textFormat: { bold: true }, backgroundColorStyle: { rgbColor: YEL }, backgroundColor: YEL, borders: { bottom: { style: 'SOLID', colorStyle: { rgbColor: {} } } } } },
        B1: { u: { stringValue: 'Precio' }, f: 'Precio' }, C1: { u: { stringValue: 'Doble' }, f: 'Doble' },
        D1: { u: { stringValue: 'Título' }, f: 'Título' },
        A2: { u: { stringValue: 'Yerba' }, f: 'Yerba' },
        B2: { u: { numberValue: 1200.5 }, f: '$ 1.200,50', t: 'CURRENCY', fmt: { numberFormat: { type: 'CURRENCY', pattern: '"$" #,##0.00' }, textFormat: { italic: true, foregroundColorStyle: { rgbColor: RED } }, horizontalAlignment: 'RIGHT' } },
        C2: { u: { formulaValue: '=B2*2' }, f: '2401' },
        A3: { u: { stringValue: 'Café' }, f: 'Café', fmt: { wrapStrategy: 'WRAP', verticalAlignment: 'MIDDLE' } },
        B3: { u: { numberValue: 800 }, f: '800' },
      },
      merges: [{ sheetId: 0, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 3, endColumnIndex: 5 }],
      cpx: { 1: 150 }, rpx: { 2: 42 } }] },
  },
};
const S = () => G.files.SS1.sheets[0];
function cellJson(c) {
  if (!c) return {};
  const v = {};
  if (c.u) { v.userEnteredValue = c.u; v.formattedValue = c.f; }
  if (c.t) v.effectiveFormat = { numberFormat: { type: c.t } };
  if (c.fmt && Object.keys(c.fmt).length) v.userEnteredFormat = JSON.parse(JSON.stringify(c.fmt));
  return v;
}
function gridData(s) {
  let mr = -1; let mc = -1;
  for (const k of Object.keys(s.cells)) { const p = at(k); mr = Math.max(mr, p.r); mc = Math.max(mc, p.c); }
  const rowData = [];
  for (let r = 0; r <= mr; r++) { const values = []; for (let c = 0; c <= mc; c++) values.push(cellJson(s.cells[key(r, c)])); rowData.push({ values }); }
  const rowMetadata = Array.from({ length: s.rowCount }, (_, i) => ({ pixelSize: s.rpx[i] || 21 }));
  const columnMetadata = Array.from({ length: s.colCount }, (_, i) => ({ pixelSize: s.cpx[i] || 100 }));
  return [{ startRow: 0, startColumn: 0, rowData, rowMetadata, columnMetadata }];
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
// Insertar/borrar como Google: corre celdas, combinadas, tamaños y las referencias de las fórmulas
function shiftSheet(s, rows, idx, delta) {
  const mv = (x) => (delta < 0 && x === idx ? null : (delta > 0 ? x >= idx : x > idx) ? x + delta : x);
  const out = {};
  for (const [k, v] of Object.entries(s.cells)) {
    const p = at(k); const x = mv(rows ? p.r : p.c); if (x == null) continue;
    const c = { ...v };
    if (c.u && c.u.formulaValue) c.u = { formulaValue: c.u.formulaValue.replace(/\b([A-Z]{1,2})(\d+)\b/g, (m, cc, rr) => { const q = { r: +rr - 1, c: colN(cc) }; const y = mv(rows ? q.r : q.c); return y == null ? '#REF!' : rows ? key(y, q.c) : key(q.r, y); }) };
    out[rows ? key(x, p.c) : key(p.r, x)] = c;
  }
  s.cells = out;
  const mp = (m) => { const o = {}; for (const [k, v] of Object.entries(m)) { const x = mv(+k); if (x != null) o[x] = v; } return o; };
  if (rows) s.rpx = mp(s.rpx); else s.cpx = mp(s.cpx);
  const a = rows ? 'startRowIndex' : 'startColumnIndex'; const b = rows ? 'endRowIndex' : 'endColumnIndex';
  s.merges = s.merges.map((M) => {
    let x = M[a]; let y = M[b] - 1;
    if (delta > 0) { if (idx <= x) { x++; y++; } else if (idx <= y) y++; } else if (idx < x) { x--; y--; } else if (idx <= y) y--;
    return { ...M, [a]: x, [b]: y + 1 };
  }).filter((M) => M.endRowIndex - M.startRowIndex > 1 || M.endColumnIndex - M.startColumnIndex > 1);
  if (rows) s.rowCount += delta; else s.colCount += delta;
}
function getPath(o, path) { let x = o; for (const p of path) { if (x == null) return undefined; x = x[p]; } return x; }
function setPath(o, path, v) {
  let x = o;
  for (let i = 0; i < path.length - 1; i++) { if (x[path[i]] == null || typeof x[path[i]] !== 'object') x[path[i]] = {}; x = x[path[i]]; }
  if (v === undefined) delete x[path[path.length - 1]]; else x[path[path.length - 1]] = JSON.parse(JSON.stringify(v));
}
const inGrid = (s, r, c) => r < s.rowCount && c < s.colCount;
function batch(s, reqs) {
  for (const q of reqs) {
    const [type, x] = Object.entries(q)[0];
    if (type === 'insertDimension') shiftSheet(s, x.range.dimension === 'ROWS', x.range.startIndex, 1);
    else if (type === 'deleteDimension') shiftSheet(s, x.range.dimension === 'ROWS', x.range.startIndex, -1);
    else if (type === 'appendDimension') { if (x.dimension === 'ROWS') s.rowCount += x.length; else s.colCount += x.length; }
    else if (type === 'updateDimensionProperties') { const m = x.range.dimension === 'ROWS' ? s.rpx : s.cpx; for (let i = x.range.startIndex; i < x.range.endIndex; i++) { if ((x.range.dimension === 'ROWS' ? 21 : 100) === x.properties.pixelSize) delete m[i]; else m[i] = x.properties.pixelSize; } }
    else if (type === 'mergeCells') s.merges.push({ ...x.range });
    else if (type === 'unmergeCells') s.merges = s.merges.filter((M) => !(M.startRowIndex === x.range.startRowIndex && M.startColumnIndex === x.range.startColumnIndex));
    else if (type === 'updateCells') {
      if (x.range) { // borrar el formato de una fila o columna entera
        for (const [k, c] of Object.entries(s.cells)) {
          const p = at(k);
          const inR = (x.range.startRowIndex == null || (p.r >= x.range.startRowIndex && p.r < x.range.endRowIndex)) && (x.range.startColumnIndex == null || (p.c >= x.range.startColumnIndex && p.c < x.range.endColumnIndex));
          if (inR && x.fields === 'userEnteredFormat') delete c.fmt;
        }
        continue;
      }
      const r = x.start.rowIndex; const c = x.start.columnIndex;
      if (!inGrid(s, r, c)) return { status: 400, json: { error: { code: 400, message: `Range exceeds grid limits. Max rows: ${s.rowCount}, max columns: ${s.colCount}` } } };
      const k = key(r, c); const cell = s.cells[k] || (s.cells[k] = {});
      cell.fmt = cell.fmt || {};
      const uef = x.rows[0].values[0].userEnteredFormat || {};
      for (const fld of x.fields.split(',')) { const path = fld.split('.').slice(1); setPath(cell.fmt, path, getPath(uef, path)); }
    } else return { status: 400, json: { error: { code: 400, message: `pedido desconocido ${type}` } } };
  }
  return null;
}
async function gfake(url, method, body, auth) {
  G.requests.push(`${method} ${decodeURIComponent(url)}`);
  if (G.offline) return { status: 0 };
  if (!/^Bearer tok-/.test(auth)) return { status: 401, json: { error: { code: 401, message: 'Request had invalid authentication credentials.' } } };
  const u = new URL(url);
  const m = /^\/v4\/spreadsheets\/([^/:]+)(\/values:batchUpdate|:batchUpdate)?$/.exec(u.pathname);
  const f = m && G.files[decodeURIComponent(m[1])];
  if (!f) return { status: 404, json: { error: { code: 404, message: 'Requested entity was not found.' } } };
  const s = f.sheets[0];
  if (m[2] === ':batchUpdate') {
    const b = JSON.parse(body);
    G.batches.push(b.requests);
    const err = batch(s, b.requests);
    return err || { status: 200, json: { replies: [] } };
  }
  if (m[2]) {
    const b = JSON.parse(body);
    for (const d of b.data) {
      const mm = /^'((?:[^']|'')*)'!([A-Z]+\d+)$/.exec(d.range);
      const p = at(mm[2]);
      if (!inGrid(s, p.r, p.c)) return { status: 400, json: { error: { code: 400, message: `Range ('Hoja 1'!${mm[2]}) exceeds grid limits. Max rows: ${s.rowCount}, max columns: ${s.colCount}` } } };
      const c = userEntered(d.values[0][0]);
      G.writes.push([mm[2], d.values[0][0]]);
      const old = s.cells[mm[2]];
      if (c) s.cells[mm[2]] = { ...c, ...(old && old.fmt ? { fmt: old.fmt } : {}), ...(old && old.t && c.u.numberValue != null ? { t: old.t } : {}) };
      else if (old && old.fmt) s.cells[mm[2]] = { fmt: old.fmt }; else delete s.cells[mm[2]];
    }
    return { status: 200, json: { totalUpdatedCells: b.data.length } };
  }
  const props = { title: f.title, locale: f.locale };
  const sp = { sheetId: s.sheetId, title: s.title, index: s.index, gridProperties: { rowCount: s.rowCount, columnCount: s.colCount } };
  if (u.searchParams.get('ranges')) return { status: 200, json: { properties: props, sheets: [{ properties: sp, merges: s.merges.map((x) => ({ ...x })), data: gridData(s) }] } };
  return { status: 200, json: { properties: props, sheets: [{ properties: sp }] } };
}
const GSI = `window.google = window.google || {}; window.__gfake = window.__gfake || {};
window.google.accounts = { oauth2: { initTokenClient(cfg) { return { requestAccessToken() { setTimeout(() => cfg.callback({ access_token: 'tok-web-1', expires_in: 3599, scope: cfg.scope }), 50); } }; } } };`;
const API_JS = `window.google = window.google || {}; window.__gfake = window.__gfake || {};
window.gapi = { load(name, o) { const P = {
  ViewId: { SPREADSHEETS: 'spreadsheets' }, DocsViewMode: { LIST: 'list' }, Response: { ACTION: 'action', DOCUMENTS: 'docs' }, Action: { PICKED: 'picked', CANCEL: 'cancel' }, Document: { ID: 'id', NAME: 'name' },
  DocsView: class { setMode() { return this; } setIncludeFolders() { return this; } },
  PickerBuilder: class { addView() { return this; } setOAuthToken() { return this; } setDeveloperKey() { return this; } setAppId() { return this; } setOrigin() { return this; } setLocale() { return this; } setTitle() { return this; } setSize() { return this; }
    setCallback(cb) { this.cb = cb; return this; } build() { const self = this; return { setVisible() { const p = window.__gfake.pick; setTimeout(() => self.cb({ action: 'picked', docs: [{ id: p.id, name: p.name }] }), 60); } }; } },
}; window.google.picker = P; setTimeout(o.callback, 10); } };`;

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const errs = [];
async function device(name, { celular = false } = {}) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.emulate({ viewport: { width: 400, height: 760, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 6.0.1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/106.0 Mobile Safari/537.36' });
  await page.setRequestInterception(true);
  page.on('request', (r) => {
    const u = r.url();
    if (u.includes('api.github.com')) r.abort();
    else if (u.startsWith('https://accounts.google.com/gsi/client')) r.respond({ status: 200, contentType: 'application/javascript', body: GSI });
    else if (u.startsWith('https://apis.google.com/js/api.js')) r.respond({ status: 200, contentType: 'application/javascript', body: API_JS });
    else r.continue();
  });
  page.on('pageerror', (e) => errs.push(`${name}: ${e.message}`));
  page.on('console', (m) => { if (/Planillas \(Google|Google Sheets|base de Google/.test(m.text())) console.log('   consola:', m.text()); });
  await page.exposeFunction('gfakeFetch', gfake);
  await page.evaluateOnNewDocument((cel) => {
    if (cel) window.__enterCelular = true;
    const of = window.fetch;
    window.fetch = async (u, o = {}) => {
      const s = String(u);
      if (!s.startsWith('https://sheets.googleapis.com/')) return of(u, o);
      const r = await window.gfakeFetch(s, o.method || 'GET', o.body || null, (o.headers || {}).Authorization || '');
      if (!r.status) throw new TypeError('Failed to fetch');
      return new Response(JSON.stringify(r.json), { status: r.status, headers: { 'Content-Type': 'application/json' } });
    };
  }, celular);
  await page.goto(URL0, { waitUntil: 'networkidle0' });
  await page.waitForSelector('.vb.on'); await wait(600);
  const tap = async (sel) => { await page.waitForSelector(sel, { visible: true }); await page.tap(sel); await wait(250); };
  const D = {
    page, tap,
    snack: () => page.$eval('#snackbar', (x) => (x.classList.contains('show') ? x.textContent : '')),
    shot: (n) => page.screenshot({ path: `${SHOTS}/g22b-${n}.png` }),
    menu: async (label) => {
      const ok = await page.$$eval('#menu-items button', (bs, l) => { const b = bs.find((x) => x.textContent.trim().startsWith(l)); if (b) b.click(); return !!b; }, label);
      await wait(400); return ok;
    },
    go: async (r) => { await page.$eval('#name-box', (x) => { x.value = ''; }); await tap('#name-box'); await page.keyboard.type(r); await page.keyboard.press('Enter'); await wait(200); },
    setCell: async (r, text) => {
      await D.go(r);
      await tap('#formula'); await page.$eval('#formula', (x) => { x.value = ''; });
      if (text) await page.keyboard.type(text);
      await page.keyboard.press('Enter'); await wait(300);
    },
    gridKey: async (k, mods = []) => { await page.focus('#grid-wrap'); for (const m of mods) await page.keyboard.down(m); await page.keyboard.press(k); for (const m of mods.reverse()) await page.keyboard.up(m); await wait(300); },
    rowMenu: async (r, label) => {
      await page.$eval(`#grid tbody th[data-r="${r}"]`, (el) => el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })));
      await wait(300); return D.menu(label);
    },
    colMenu: async (c, label) => {
      await page.$eval(`#grid thead th[data-c="${c}"]`, (el) => el.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true })));
      await wait(300); return D.menu(label);
    },
    stored: () => page.evaluate(() => new Promise((res) => {
      const rq = indexedDB.open('planillas');
      rq.onsuccess = () => { const tx = rq.result.transaction('files'); const all = tx.objectStore('files').getAll(); all.onsuccess = () => res(all.result); };
    })),
    syncNow: async () => { await page.$eval('#g-banner', (b) => b.click()); await wait(300); await D.menu('Actualizar ahora'); await wait(1500); },
  };
  D.gfile = async () => (await D.stored()).find((f) => f.g && f.g.id === 'SS1');
  return D;
}
const mcell = (k) => S().cells[k] || null;
const sendCount = () => G.writes.length;

// ---------- 1. Abrir: el formato de Google llega ----------
const W = await device('pc');
await W.page.evaluate(() => { window.__gfake = { pick: { id: 'SS1', name: 'Formatos' } }; });
await W.tap('#btn-files'); await W.tap('#files-google'); await wait(1800);
let f = await W.gfile();
check('se abrió', !!f, JSON.stringify(f && f.g));
const st = f.styles || {};
check('A1: negrita, relleno amarillo y borde abajo', st.A1 && st.A1.b && st.A1.bg === '#FFFF00' && st.A1.bd && st.A1.bd.b && st.A1.bd.b.st === 'thin', JSON.stringify(st.A1));
check('B2: cursiva, rojo, a la derecha (sin formato de número de Google en el estilo)', st.B2 && st.B2.i && st.B2.fc === '#FF0000' && st.B2.ha === 'right' && !st.B2.nf, JSON.stringify(st.B2));
check('A3: ajustar texto y al medio', st.A3 && st.A3.wr && st.A3.va === 'middle', JSON.stringify(st.A3));
check('combinada D1:E1', JSON.stringify(f.merges) === '["D1:E1"]', JSON.stringify(f.merges));
check('ancho de B (150 px) y alto de la fila 3 (42 px)', Math.round(f.colW[1] * 7 + 5) === 150 && Math.round((f.rowH[2] * 4) / 3) === 42, JSON.stringify([f.colW, f.rowH]));
check('en la Grilla se ve: A1 en negrita, D1 combinada', await W.page.evaluate(() => { const a = document.querySelector('#grid td[data-r="0"][data-c="0"]'); const d = document.querySelector('#grid td[data-r="0"][data-c="3"]'); return a && /font-weight:\s*700/.test(a.getAttribute('style') || '') && d && d.colSpan === 2; }));
await W.shot('1-abierta');
await wait(1500);
check('abrir no manda nada a Google', G.batches.length === 0 && G.writes.length === 0, JSON.stringify([G.batches, G.writes]));

// ---------- 2. Formato hecho en la app → Google (solo lo que cambió) ----------
await W.go('B2'); await W.gridKey('b', ['Control']); // negrita en B2 (ya tenía cursiva y formato de moneda en Google)
await wait(1500);
const fb = G.batches.flat().filter((q) => q.updateCells && q.updateCells.start);
check('se manda updateCells de B2 con solo textFormat.bold', fb.length === 1 && fb[0].updateCells.fields === 'userEnteredFormat.textFormat.bold' && fb[0].updateCells.start.rowIndex === 1 && fb[0].updateCells.start.columnIndex === 1, JSON.stringify(fb));
check('en Google: B2 negrita, sigue cursiva, rojo y con su formato de moneda', mcell('B2').fmt.textFormat.bold === true && mcell('B2').fmt.textFormat.italic === true && mcell('B2').fmt.numberFormat && mcell('B2').fmt.numberFormat.type === 'CURRENCY', JSON.stringify(mcell('B2').fmt));
check('sin valores mandados', G.writes.length === 0, JSON.stringify(G.writes));
G.batches = [];
// Sacar el relleno de A1 y centrar: los dos campos (y nada más)
await W.page.evaluate(() => { /* desde el menú de formato sería igual: se usa el atajo de centrar */ });
await W.go('A1'); await W.gridKey('e', ['Control', 'Shift']);
await wait(1500);
const fa = G.batches.flat().filter((q) => q.updateCells && q.updateCells.start);
check('centrar A1 → horizontalAlignment CENTER, sin tocar negrita ni borde', fa.length === 1 && fa[0].updateCells.fields === 'userEnteredFormat.horizontalAlignment' && mcell('A1').fmt.horizontalAlignment === 'CENTER' && mcell('A1').fmt.textFormat.bold && mcell('A1').fmt.borders.bottom, JSON.stringify(fa));
G.batches = [];

// ---------- 3. Formato cambiado por la otra persona → app (sin pisar el formato de número de la app) ----------
await W.page.evaluate(() => new Promise((res) => {
  const rq = indexedDB.open('planillas');
  rq.onsuccess = () => { const tx = rq.result.transaction('files', 'readwrite'); const os = tx.objectStore('files'); const g = os.getAll(); g.onsuccess = () => { const x = g.result.find((y) => y.g); x.styles.B3 = { nf: '#,##0.00' }; os.put(x); }; tx.oncomplete = res; };
}));
await W.page.evaluate(() => location.reload()); await W.page.waitForSelector('.vb.on'); await wait(1500);
S().cells.B3.fmt = { textFormat: { bold: true, foregroundColorStyle: { rgbColor: { red: 0, green: 0, blue: 1 } } } };
delete S().cells.A1.fmt.backgroundColorStyle; delete S().cells.A1.fmt.backgroundColor;
S().cpx[2] = 200; // ancho de C
await W.syncNow();
f = await W.gfile();
check('llegan: B3 negrita azul, A1 sin relleno, ancho de C', f.styles.B3 && f.styles.B3.b && f.styles.B3.fc === '#0000FF' && !f.styles.A1.bg && f.styles.A1.b && Math.round(f.colW[2] * 7 + 5) === 200, JSON.stringify([f.styles.B3, f.styles.A1, f.colW]));
check('B3 conserva el formato de número de la app', f.styles.B3 && f.styles.B3.nf === '#,##0.00', JSON.stringify(f.styles.B3));
check('aviso de cambios', /Llegaron \d+ cambios/.test(await W.snack()), await W.snack());
await wait(1500);
check('traer no manda nada de vuelta', G.batches.length === 0 && G.writes.length === 0, JSON.stringify([G.batches, G.writes]));

// ---------- 4. Combinar y ancho desde la app ----------
await W.go('A8:B8'); await W.gridKey('m', ['Control']);
await wait(1500);
check('combinar A8:B8 → mergeCells', G.batches.flat().some((q) => q.mergeCells && q.mergeCells.range.startRowIndex === 7 && q.mergeCells.range.endColumnIndex === 2) && S().merges.length === 2, JSON.stringify(G.batches));
G.batches = [];
await W.go('A8'); await W.gridKey('m', ['Control']); // separar
await wait(1500);
check('separar → unmergeCells', G.batches.flat().some((q) => q.unmergeCells) && S().merges.length === 1, JSON.stringify(G.batches));
G.batches = [];

// ---------- 5. Insertar y borrar filas como en Google ----------
G.writes = [];
const before = JSON.stringify(Object.keys(S().cells).sort());
await W.go('A2');
check('menú de la fila 2: Insertar fila arriba', await W.rowMenu(1, 'Insertar filas arriba').then(async (r) => { await new Promise((ok) => setTimeout(ok, 150)); await W.page.evaluate(() => { const i = document.getElementById('dialog-input'); if (i) [...document.querySelectorAll('#dialog-actions button')].pop().click(); }); await new Promise((ok) => setTimeout(ok, 150)); return r; }));
await wait(2000);
const ins = G.batches.flat();
check('insertDimension ROWS 1..2 (y la fila nueva en blanco y de alto normal)', ins[0] && ins[0].insertDimension && ins[0].insertDimension.range.dimension === 'ROWS' && ins[0].insertDimension.range.startIndex === 1 && ins.some((q) => q.updateCells && q.updateCells.range && q.updateCells.fields === 'userEnteredFormat') && ins.some((q) => q.updateDimensionProperties && q.updateDimensionProperties.properties.pixelSize === 21), JSON.stringify(ins));
check('no manda las celdas corridas', G.writes.length === 0 && ins.filter((q) => q.updateCells && q.updateCells.start).length === 0, JSON.stringify([G.writes, ins.length]));
check('en Google: Yerba en A3, fórmula corrida =B3*2 en C3, alto de 42 en la fila 4', mcell('A3')?.u?.stringValue === 'Yerba' && mcell('C3')?.u?.formulaValue === '=B3*2' && S().rpx[3] === 42 && !mcell('A2'), JSON.stringify([mcell('A3'), mcell('C3'), S().rpx]));
G.batches = [];
await W.syncNow();
f = await W.gfile();
check('después de leer: nada cambia ni se manda', G.writes.length === 0 && G.batches.length === 0 && f.cells.A3 === 'Yerba' && f.cells.C3 === '=B3*2' && !f.cells.A2, JSON.stringify([G.writes, G.batches, f.cells.A3, f.cells.C3]));
// Deshacer → borrar en Google
await W.gridKey('z', ['Control']); await wait(2000);
const un = G.batches.flat();
check('Deshacer → deleteDimension de la fila 2', un.length && un[0].deleteDimension && un[0].deleteDimension.range.startIndex === 1, JSON.stringify(un));
check('Google como al principio', JSON.stringify(Object.keys(S().cells).sort()) === before && mcell('A2')?.u?.stringValue === 'Yerba' && mcell('C2')?.u?.formulaValue === '=B2*2' && S().rpx[2] === 42, JSON.stringify(Object.keys(S().cells)));
check('sin celdas mandadas', G.writes.length === 0, JSON.stringify(G.writes));
G.batches = [];
// Borrar la fila 3 (Café) y Rehacer/Deshacer
await W.rowMenu(2, 'Eliminar fila 3'); await wait(2000);
check('borrar fila 3 → deleteDimension 2', G.batches.flat().some((q) => q.deleteDimension && q.deleteDimension.range.startIndex === 2) && !Object.values(S().cells).some((c) => c.u && c.u.stringValue === 'Café'), JSON.stringify(G.batches));
G.batches = [];
await W.gridKey('z', ['Control']); await wait(2500);
const und = G.batches.flat();
check('Deshacer el borrado → insertDimension y vuelve Café con su formato (ajustar, al medio) y su alto', und.some((q) => q.insertDimension && q.insertDimension.range.startIndex === 2) && mcell('A3')?.u?.stringValue === 'Café' && mcell('A3').fmt && mcell('A3').fmt.wrapStrategy === 'WRAP' && S().rpx[2] === 42, JSON.stringify([und, mcell('A3'), S().rpx]));
G.batches = []; G.writes = [];
await W.syncNow();
f = await W.gfile();
check('y queda estable', G.writes.length === 0 && G.batches.length === 0 && f.cells.A3 === 'Café', JSON.stringify([G.writes, G.batches]));

// ---------- 6. Columnas ----------
await W.colMenu(1, 'Insertar columnas a la izquierda').then(async (r) => { await new Promise((ok) => setTimeout(ok, 150)); await W.page.evaluate(() => { const i = document.getElementById('dialog-input'); if (i) [...document.querySelectorAll('#dialog-actions button')].pop().click(); }); await new Promise((ok) => setTimeout(ok, 150)); return r; }); await wait(2000);
check('insertar columna B → insertDimension COLUMNS 1', G.batches.flat().some((q) => q.insertDimension && q.insertDimension.range.dimension === 'COLUMNS' && q.insertDimension.range.startIndex === 1), JSON.stringify(G.batches));
check('en Google: Precio en C1, combinada E1:F1, =C2*2 en D2, ancho 150 en C', mcell('C1')?.u?.stringValue === 'Precio' && S().merges[0].startColumnIndex === 4 && mcell('D2')?.u?.formulaValue === '=C2*2' && S().cpx[2] === 150, JSON.stringify([S().merges, mcell('D2'), S().cpx]));
G.batches = []; G.writes = [];
await W.syncNow();
f = await W.gfile();
check('estable con la columna nueva', G.writes.length === 0 && G.batches.length === 0 && f.cells.D2 === '=C2*2' && JSON.stringify(f.merges) === '["E1:F1"]', JSON.stringify([G.writes, f.cells.D2, f.merges]));
await W.colMenu(1, 'Eliminar columna B'); await wait(2000);
check('borrar columna B → deleteDimension COLUMNS', G.batches.flat().some((q) => q.deleteDimension && q.deleteDimension.range.dimension === 'COLUMNS') && mcell('B1')?.u?.stringValue === 'Precio', JSON.stringify(G.batches));
G.batches = []; G.writes = [];

// ---------- 7. Escribir fuera de la pestaña de Google (20 filas): la agranda ----------
await W.setCell('A25', 'Lejos'); await wait(1500);
check('appendDimension antes de escribir A25', G.batches.flat().some((q) => q.appendDimension && q.appendDimension.dimension === 'ROWS' && q.appendDimension.length >= 5) && mcell('A25')?.u?.stringValue === 'Lejos', JSON.stringify([G.batches, S().rowCount]));
G.batches = []; G.writes = [];

// ---------- 8. Salto de línea en la PC (Alt+Enter) ----------
await W.go('A6');
await W.gridKey('Enter'); // escribir en la celda
await W.page.keyboard.type('uno');
await W.page.keyboard.down('Alt'); await W.page.keyboard.press('Enter'); await W.page.keyboard.up('Alt');
await W.page.keyboard.type('dos');
const edH = await W.page.$eval('#cell-ed', (x) => [x.hidden, x.value, x.offsetHeight, document.getElementById('formula').offsetHeight]);
// v0.2.0: el cuadro de la celda no crece (no tapa otras celdas); la barra de fórmula muestra los dos renglones
check('PC: Alt+Enter mete el salto y la barra de fórmula crece', !edH[0] && edH[1] === 'uno\ndos' && edH[2] < 40 && edH[3] > 45, JSON.stringify(edH));
await W.page.keyboard.press('Enter'); await wait(1500);
f = await W.gfile();
const td6 = await W.page.$eval('#grid td[data-r="5"][data-c="0"]', (x) => [x.classList.contains('ml'), x.offsetHeight, getComputedStyle(x).whiteSpace]);
check('PC: Enter confirma; la celda tiene los dos renglones y se ven', f.cells.A6 === 'uno\ndos' && td6[0] && td6[1] > 30 && td6[2] === 'pre', JSON.stringify([f.cells.A6, td6]));
check('a Google va el texto con el salto', mcell('A6')?.u?.stringValue === 'uno\ndos', JSON.stringify(mcell('A6')));
await W.shot('8-renglones');
// Barra de fórmula
await W.go('A7'); await W.tap('#formula'); await W.page.$eval('#formula', (x) => { x.value = ''; });
await W.page.keyboard.type('a'); await W.page.keyboard.down('Alt'); await W.page.keyboard.press('Enter'); await W.page.keyboard.up('Alt'); await W.page.keyboard.type('b');
check('barra de fórmula: dos renglones a la vista', await W.page.$eval('#formula', (x) => x.offsetHeight > 45 && x.value === 'a\nb'));
await W.page.keyboard.press('Enter'); await wait(500);
check('barra de fórmula: Enter confirma', (await W.gfile()).cells.A7 === 'a\nb');
// Texto de Google con salto
S().cells.A9 = { u: { stringValue: 'x\ny\nz' }, f: 'x\ny\nz' };
await W.syncNow();
check('de Google llega con los saltos', (await W.gfile()).cells.A9 === 'x\ny\nz');
// Reporte
await W.page.evaluate(() => document.querySelector('.vb[data-v="reporte"]').click()); await wait(800);
check('Reporte: la celda muestra los renglones', await W.page.evaluate(() => [...document.querySelectorAll('#rep-table td > div.ml')].some((d) => d.textContent === 'uno\ndos' && getComputedStyle(d).whiteSpace === 'pre')));
await W.shot('8-reporte');
// Ficha (PC): Alt+Enter salto, Enter pasa al campo siguiente
await W.page.evaluate(() => document.querySelector('.vb[data-v="tabla"]').click()); await wait(500);
await W.go('A6');
await W.page.evaluate(() => document.querySelector('.vb[data-v="ficha"]').click()); await wait(800);
const ta = await W.page.$eval('#ff0', (x) => [x.tagName, x.value, x.offsetHeight]);
check('Ficha: el campo de texto es un cuadro con los dos renglones', ta[0] === 'TEXTAREA' && ta[1] === 'uno\ndos' && ta[2] > 55, JSON.stringify(ta));
await W.page.focus('#ff0'); await W.page.$eval('#ff0', (x) => x.setSelectionRange(x.value.length, x.value.length));
await W.page.keyboard.down('Alt'); await W.page.keyboard.press('Enter'); await W.page.keyboard.up('Alt'); await W.page.keyboard.type('tres');
await W.page.keyboard.press('Enter'); await wait(800);
check('Ficha (PC): Alt+Enter = salto; Enter pasa al campo siguiente', (await W.gfile()).cells.A6 === 'uno\ndos\ntres' && (await W.page.evaluate(() => document.activeElement && document.activeElement.id)) === 'ff1', await W.page.evaluate(() => document.activeElement && document.activeElement.id));
await W.shot('8-ficha');
await W.page.evaluate(() => document.querySelector('.vb[data-v="tabla"]').click()); await wait(500);

// ---------- 9. Celular: Enter = salto de línea ----------
const M = await device('celular', { celular: true });
await M.page.evaluate(() => { window.__gfake = { pick: { id: 'SS1', name: 'Formatos' } }; });
await M.page.evaluate(() => document.querySelector('.vb[data-v="tabla"]').click()); await wait(400);
await M.go('B10'); await M.tap('#grid td[data-r="9"][data-c="1"]'); // segundo toque: escribir en la celda
check('celular: la tecla Enter dice «salto»', (await M.page.$eval('#cell-ed', (x) => [x.hidden, x.getAttribute('enterkeyhint')])).join() === 'false,enter', JSON.stringify(await M.page.$eval('#cell-ed', (x) => [x.hidden, x.getAttribute('enterkeyhint')])));
await M.page.keyboard.type('hola'); await M.page.keyboard.press('Enter'); await M.page.keyboard.type('chau');
check('celular: Enter mete el salto y sigue escribiendo', await M.page.$eval('#cell-ed', (x) => !x.hidden && x.value === 'hola\nchau'));
await M.tap('#grid td[data-r="12"][data-c="3"]'); await wait(500);
let mf = (await M.stored()).find((x) => !x.g);
check('celular: tocar otra celda confirma', mf && mf.cells.B10 === 'hola\nchau', JSON.stringify(mf && mf.cells));
await M.tap('#grid td[data-r="12"][data-c="3"]');
await M.page.keyboard.type('=1+1');
check('celular: en una fórmula, la tecla dice «listo»', (await M.page.$eval('#cell-ed', (x) => x.getAttribute('enterkeyhint'))) === 'done');
await M.page.keyboard.press('Enter'); await wait(500);
mf = (await M.stored()).find((x) => !x.g);
check('celular: en una fórmula, Enter confirma', mf.cells.D13 === '=1+1' && (await M.page.$eval('#cell-ed', (x) => x.hidden || x.value === '')), JSON.stringify(mf.cells));
// Ficha en el celular
await M.go('B10');
await M.page.evaluate(() => document.querySelector('.vb[data-v="ficha"]').click()); await wait(800);
const ta2 = await M.page.$eval('#ff1', (x) => [x.tagName, x.value, x.getAttribute('enterkeyhint')]);
check('celular, Ficha: cuadro con los renglones y tecla «salto»', ta2[0] === 'TEXTAREA' && ta2[1] === 'hola\nchau' && ta2[2] === 'enter', JSON.stringify(ta2));
await M.page.focus('#ff1'); await M.page.$eval('#ff1', (x) => x.setSelectionRange(x.value.length, x.value.length));
await M.page.keyboard.press('Enter'); await M.page.keyboard.type('otra'); await wait(800);
mf = (await M.stored()).find((x) => !x.g);
check('celular, Ficha: Enter = salto (se queda en el campo)', mf.cells.B10 === 'hola\nchau\notra' && (await M.page.evaluate(() => document.activeElement.id)) === 'ff1', JSON.stringify(mf.cells.B10));
await M.shot('9-celular-ficha');

check('sin errores en la página', errs.length === 0, errs.join(' | '));
await browser.close();
console.log(mal ? `\n${mal} MAL` : '\nTODO OK');
process.exit(mal ? 1 : 0);

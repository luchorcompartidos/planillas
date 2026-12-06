// Prueba en Chrome (PC de 1400 × 900 con mouse y teclado) del paso 11 (v0.0.21): Windows como PWA.
// Manifiesto (id, display, atajos del ícono, launch_handler, íconos), «Instalar como app…» (con el cuadro del navegador
// simulado y sin él: instrucciones), app instalada (display-mode: standalone emulado), atajos del ícono (?accion=… y
// launchQueue simulado), atajos de teclado (Ctrl+/, F1, Esc, Alt+1/2/3, Ctrl+S, Ctrl+Mayús+S, Ctrl+O, Ctrl+F, AvPág)
// y la ventana ancha (Ficha, barras y diálogos no se estiran). Al final, el celular sigue igual.
// Antes: bash pruebas/app/armar.sh. Capturas en /tmp/app-capturas (pwa-*.png).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const SHOTS = '/tmp/app-capturas'; mkdirSync(SHOTS, { recursive: true });
const URL0 = 'http://localhost:8765/';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
await fetch(`${URL0}__fs/reset`, { method: 'POST' });

// ---------- 1. Manifiesto ----------
const man = await (await fetch(`${URL0}manifest.webmanifest`)).json();
check('manifiesto: id, display standalone, scope', man.id === './' && man.display === 'standalone' && man.scope === './' && man.start_url === './');
check('manifiesto: atajos Nueva y Mis planillas', man.shortcuts?.length === 2 && man.shortcuts[0].url === './?accion=nueva' && man.shortcuts[1].url === './?accion=planillas');
check('manifiesto: launch_handler focus-existing', JSON.stringify(man.launch_handler?.client_mode || '').includes('focus-existing'));
let iconsOk = man.icons.some((i) => i.purpose === 'maskable') && man.icons.some((i) => i.sizes === '512x512' && i.purpose === 'any');
for (const i of [...man.icons, ...man.shortcuts.flatMap((s) => s.icons)]) iconsOk = iconsOk && (await fetch(URL0 + i.src)).ok;
check('manifiesto: íconos (any 192/512, maskable, svg) existen', iconsOk);

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const errs = [];
async function device(name, { url = URL0, before, phone = false } = {}) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  if (phone) await page.emulate({ viewport: { width: 360, height: 700, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 6.0.1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/106.0 Mobile Safari/537.36' });
  else await page.setViewport({ width: 1400, height: 900 });
  await page.setRequestInterception(true);
  page.on('request', (r) => { if (r.url().includes('api.github.com')) r.abort(); else r.continue(); });
  page.on('pageerror', (e) => errs.push(`${name}: ${e.message}`));
  if (before) await before(page);
  await page.goto(url, { waitUntil: 'networkidle0' });
  await page.waitForSelector('.vb.on'); await wait(600);
  const txt = (sel) => page.$eval(sel, (x) => x.textContent.trim()).catch(() => '');
  return {
    page, txt,
    title: () => page.$eval('#dialog', (x) => (x.hidden ? '' : document.getElementById('dialog-title').textContent)),
    menuItems: () => page.$$eval('#menu-items .menu-item', (bs) => bs.map((b) => b.textContent)),
    menuOpen: () => page.$eval('#menu', (x) => !x.hidden),
    clickItem: async (label) => { await page.$$eval('#menu-items .menu-item', (bs, l) => bs.find((b) => b.textContent === l)?.click(), label); await wait(400); },
    snack: () => page.$eval('#snackbar', (x) => (x.classList.contains('show') ? x.textContent : '')),
    view: () => page.$eval('.vb.on', (x) => x.dataset.v),
    key: async (combo) => {
      const ks = combo.split('+');
      for (const k of ks.slice(0, -1)) await page.keyboard.down(k);
      await page.keyboard.press(ks[ks.length - 1]);
      for (const k of ks.slice(0, -1).reverse()) await page.keyboard.up(k);
      await wait(350);
    },
    shot: (n) => page.screenshot({ path: `${SHOTS}/pwa-${n}.png` }),
  };
}

// ---------- 2. Web en la PC: Instalar como app ----------
const W = await device('web');
await W.page.click('#btn-file-menu'); await wait(300);
let items = await W.menuItems();
check('⋮ tiene «Instalar como app…» y «Atajos de teclado»', items.includes('Instalar como app…') && items.includes('Atajos de teclado (Ctrl+/)'), items.slice(-3).join(' | '));
await W.clickItem('Instalar como app…');
check('sin el cuadro del navegador: instrucciones', (await W.title()) === 'Instalar como app' && /Chrome|Edge/.test(await W.txt('#dialog-body')));
await W.shot('1-instrucciones');
await W.key('Escape');
check('Esc cierra la ventana', (await W.title()) === '');
// Cuadro del navegador simulado
await W.page.evaluate(() => {
  const e = new Event('beforeinstallprompt', { cancelable: true });
  window.__prompted = 0;
  e.prompt = () => { window.__prompted++; return Promise.resolve(); };
  e.userChoice = Promise.resolve({ outcome: 'accepted' });
  window.dispatchEvent(e);
  window.__bipPrevented = e.defaultPrevented;
});
check('beforeinstallprompt: se guarda (preventDefault)', await W.page.evaluate(() => window.__bipPrevented));
await W.page.click('#btn-file-menu'); await wait(300);
await W.clickItem('Instalar como app…');
check('con el cuadro: se abre el del navegador (sin instrucciones)', (await W.page.evaluate(() => window.__prompted)) === 1 && (await W.title()) === '');
await W.page.evaluate(() => window.dispatchEvent(new Event('appinstalled'))); await wait(300);
check('appinstalled: aviso', /quedó instalada/.test(await W.snack()));

// ---------- 3. Teclado ----------
await W.page.click('.vb[data-v="tabla"]'); await wait(300);
const type = async (refc, text) => {
  await W.page.$eval('#name-box', (x) => { x.value = ''; });
  await W.page.click('#name-box'); await W.page.keyboard.type(refc); await W.page.keyboard.press('Enter'); await wait(120);
  await W.page.click('#formula'); await W.page.$eval('#formula', (x) => { x.value = ''; });
  await W.page.keyboard.type(text); await W.page.keyboard.press('Enter'); await wait(200);
};
await W.page.click('#grid-wrap'); await wait(150);
for (const [r, t] of [['A1', 'Nombre'], ['B1', 'Rubro'], ['A2', 'Ana'], ['B2', 'Ventas'], ['A3', 'Beto'], ['B3', 'Compras'], ['A4', 'Caro'], ['B4', 'Ventas']]) await type(r, t);
await W.page.click('#grid-wrap'); await wait(200);
await W.key('Control+/');
check('Ctrl+/ abre los atajos', (await W.title()) === 'Atajos de teclado');
await W.shot('2-atajos');
await W.key('Escape');
await W.key('F1');
check('F1 también', (await W.title()) === 'Atajos de teclado');
await W.key('Escape');
await W.key('Alt+Digit1'); const v1 = await W.view();
await W.key('Alt+Digit2'); const v2 = await W.view();
await W.key('Alt+Digit3'); const v3 = await W.view();
check('Alt+1/2/3 → Reporte, Ficha, Grilla', v1 === 'reporte' && v2 === 'ficha' && v3 === 'tabla', `${v1} ${v2} ${v3}`);
await W.page.click('#grid-wrap'); await wait(150);
await W.key('Control+KeyS');
check('Ctrl+S: guardado', /Guardado/.test(await W.snack()));
const cdp = await W.page.createCDPSession();
await cdp.send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: '/tmp/app-descargas' }).catch(() => {});
await W.key('Control+Shift+KeyS'); await wait(1500);
check('Ctrl+Mayús+S: exporta el .xlsx', /Descargado: .*\.xlsx/.test(await W.snack()), await W.snack());
const [chooser] = await Promise.all([W.page.waitForFileChooser({ timeout: 3000 }).catch(() => null), W.key('Control+KeyO')]);
check('Ctrl+O: elegir archivos para importar', !!chooser && chooser.isMultiple());
if (chooser) await chooser.cancel();
// Ficha y AvPág (desde el registro 2: A3)
await W.page.$eval('#name-box', (x) => { x.value = ''; });
await W.page.click('#name-box'); await W.page.keyboard.type('A3'); await W.page.keyboard.press('Enter'); await wait(150);
await W.key('Alt+Digit2');
const p0 = await W.txt('#f-pos');
await W.page.click('#ficha-fields [data-c]'); await wait(100);
await W.key('PageUp'); const p1 = await W.txt('#f-pos');
await W.key('PageDown'); const p2 = await W.txt('#f-pos');
check('Ficha: AvPág / RePág cambian de registro', p0 !== p1 && p2 === p0, `${p0} → ${p1} → ${p2}`);
// Ventana ancha
const fw = await W.page.$eval('#ficha-fields [data-c]', (x) => x.getBoundingClientRect().width);
check('Ficha centrada (no se estira a 1400 px)', fw <= 760 && fw > 600, `${Math.round(fw)} px`);
await W.shot('3-ficha-ancha');
await W.key('Alt+Digit3');
const tw = await W.page.$$eval('#grid-bar .tool', (bs) => bs.map((b) => Math.round(b.getBoundingClientRect().width)));
check('Barra de la Grilla: botones de ancho normal', tw.every((w) => w >= 110 && w < 200), tw.join(','));
await W.shot('4-grilla-ancha');
// Reporte y Ctrl+F
await W.key('Alt+Digit1');
const hasQ = await W.page.$eval('#rep-herr', (x) => !x.hidden).catch(() => false);
await W.key('Control+KeyF');
const focusedQ = await W.page.evaluate(() => document.activeElement?.id);
check('Reporte: Ctrl+F va al buscador', !hasQ || focusedQ === 'rep-q', hasQ ? focusedQ : 'sin buscador visible');
await W.shot('5-reporte-ancho');
await W.page.click('#rep-scroll'); await wait(100);
// Esc: menú y Mis planillas
await W.page.click('#btn-file-menu'); await wait(300);
await W.key('Escape');
check('Esc cierra el menú ⋮', !(await W.menuOpen()));
await W.page.click('#btn-files'); await wait(400);
await W.key('Escape');
check('Esc cierra Mis planillas', await W.page.$eval('#files', (x) => x.hidden));
const dw = await (async () => { await W.page.click('#btn-version'); await wait(300); const w = await W.page.$eval('#dialog', (x) => x.getBoundingClientRect().width); await W.key('Escape'); return w; })();
check('Diálogo de ancho acotado', dw <= 480, `${Math.round(dw)} px`);

// ---------- 4. App instalada (display-mode: standalone) ----------
// display-mode: standalone simulado con matchMedia (Chrome headless no lo emula: ni emulateMediaFeatures ni CDP)
const P = await device('pwa', {
  before: (page) => page.evaluateOnNewDocument(() => {
    const mm = window.matchMedia.bind(window);
    window.matchMedia = (q) => (/display-mode:\s*standalone/.test(q) ? { matches: true, media: q, addEventListener() {}, removeEventListener() {} } : mm(q));
  }),
});
const isPwa = await P.page.evaluate(() => matchMedia('(display-mode: standalone)').matches && document.documentElement.classList.contains('pwa'));
check('instalada: clase pwa', isPwa);
await P.page.click('#btn-file-menu'); await wait(300);
items = await P.menuItems();
check('instalada: sin «Instalar como app…» (sí los atajos)', !items.includes('Instalar como app…') && items.includes('Atajos de teclado (Ctrl+/)'));
await P.key('Escape');
await P.page.click('#btn-version'); await wait(300);
check('instalada: la versión lo dice', /App instalada/.test(await P.txt('#dialog-body')));
await P.key('Escape');

// ---------- 5. Atajos del ícono ----------
const N = await device('nueva', { url: `${URL0}?accion=nueva` });
check('?accion=nueva → «Planilla nueva»', (await N.title()) === 'Planilla nueva');
check('?accion=… se saca de la dirección', !(await N.page.evaluate(() => location.search)));
await N.page.$$eval('#dialog-actions button', (bs) => bs.find((b) => b.textContent === 'Crear')?.click()); await wait(500);
check('… y la crea', /Planilla \d/.test(await N.txt('#file-title')), await N.txt('#file-title'));
const M = await device('planillas', { url: `${URL0}?accion=planillas` });
check('?accion=planillas → Mis planillas', await M.page.$eval('#files', (x) => !x.hidden));
// launchQueue (app ya abierta): la primera entrega es la misma apertura y no se repite
const L = await device('launchQueue', {
  before: (page) => page.evaluateOnNewDocument(() => { Object.defineProperty(window, 'launchQueue', { configurable: true, value: { setConsumer(fn) { window.__lq = fn; } } }); }),
});
await L.page.evaluate(() => window.__lq({ targetURL: location.href })); await wait(400);
check('launchQueue: la apertura no hace nada', !(await L.page.$eval('#files', (x) => !x.hidden)) && (await L.title()) === '');
await L.page.evaluate(() => window.__lq({ targetURL: new URL('./?accion=planillas', location.href).href })); await wait(600);
check('launchQueue: «Mis planillas» con la app abierta', await L.page.$eval('#files', (x) => !x.hidden));

// ---------- 6. Celular: igual que antes ----------
const C = await device('celular', { phone: true });
const cw = await C.page.$$eval('#grid-bar .tool', (bs) => bs.map((b) => Math.round(b.getBoundingClientRect().width)));
await C.page.click('.vb[data-v="tabla"]'); await wait(300);
const cw2 = await C.page.$$eval('#grid-bar .tool', (bs) => bs.reduce((a, b) => a + b.getBoundingClientRect().width, 0));
check('celular: la barra de la Grilla ocupa el ancho (como antes)', cw2 > 300, `${Math.round(cw2)} px (${cw.join(',')})`);
await C.page.tap('#btn-file-menu'); await wait(300);
items = await C.menuItems();
check('celular (web): «Instalar como app…» está', items.includes('Instalar como app…'));
await C.shot('6-celular-menu');

check('sin errores de la página', !errs.length, errs.join(' | '));
await browser.close();
console.log(mal ? `\n${mal} MAL` : '\nTODO OK');
process.exit(mal ? 1 : 0);

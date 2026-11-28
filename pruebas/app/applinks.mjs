// Prueba en Chrome (celular de 360 px) de la Etapa 2b-2b-2 (v0.0.13): App Links. Simula el APK con
// capacitor-simulado.mjs (`window.__capsim = { nativo: true, launchUrl }`): el link que Android le pasa a la app al
// abrirla (getLaunchUrl) y el que llega con la app abierta (appUrlOpen). Cuentas: L = Lucho (dueño, en la web),
// A = Ana (verificada, en el "APK") y un "APK" sin sesión.
// Puntos: abrir la app desde el link sin acceso → «Pedir acceso»; con acceso, el link (appUrlOpen) abre la planilla;
// el mismo link dos veces seguidas (en 2 s) se toma una vez; un link sin `#/planilla/…` (por ejemplo «Continuar» de un correo)
// solo abre la app; sin sesión → «Planilla compartida» y el link queda guardado; la web sigue igual.
// Antes: bash pruebas/app/armar.sh. Capturas en /tmp/app-capturas (al-*.png).
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const SHOTS = '/tmp/app-capturas'; mkdirSync(SHOTS, { recursive: true });
const URL0 = 'http://localhost:8765/';
const PASS = 'clave12345abc';
const L_MAIL = 'lucho@example.com'; const A_MAIL = 'ana@example.com';
const CUENTAS = {
  [L_MAIL]: { uid: 'u1', pass: PASS, verified: true, name: 'Lucho' },
  [A_MAIL]: { uid: 'u2', pass: PASS, verified: true, name: 'Ana' },
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
const fsApi = (p, body) => fetch(`${URL0}__fs/${p}`, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {}).then((r) => r.json());
const dump = () => fsApi('dump');
const sheet = async (id) => (await dump())[`sheets/${id}`];
const reqs = async () => { const d = await dump(); return Object.keys(d).filter((k) => k.startsWith('sheetRequests/')).map((k) => ({ id: k.split('/')[1], ...d[k] })); };

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const errs = [];
// nativo: simula el APK; launchUrl: el link con el que Android abre la app
async function device(name, mail, { nativo = false, launchUrl = '' } = {}) {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  await page.emulate({ viewport: { width: 360, height: 700, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 6.0.1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/106.0 Mobile Safari/537.36' });
  await page.setRequestInterception(true);
  page.on('request', (r) => { if (r.url().includes('api.github.com')) r.abort(); else r.continue(); });
  page.on('pageerror', (e) => errs.push(`${name}: ${e.message}`));
  if (process.env.DEBUG) page.on('console', (m) => console.log(`[${name}] ${m.text()}`));
  await page.goto(URL0, { waitUntil: 'networkidle0' });
  await page.evaluate((c, m, u) => {
    localStorage.clear(); localStorage.setItem('fb-sim-cuentas', JSON.stringify(c));
    if (!m) return;
    localStorage.setItem('fb-sim-sesion', JSON.stringify(m)); localStorage.setItem('fb-sim-sesion-t', String(Date.now()));
    localStorage.setItem('planillas-cuenta', m); localStorage.setItem(`planillas-nube-preguntado-${u}`, '1');
  }, CUENTAS, mail, mail ? CUENTAS[mail].uid : '');
  if (nativo) await page.evaluateOnNewDocument((s) => { window.__capsim = s; }, { nativo: true, launchUrl });
  await page.goto('about:blank');
  await page.goto(URL0, { waitUntil: 'networkidle0' });
  await page.waitForSelector('.vb.on'); await wait(1200);
  const d = {
    page,
    shot: (n) => page.screenshot({ path: `${SHOTS}/al-${name}-${n}.png` }),
    tap: async (sel) => { await page.waitForSelector(sel, { visible: true }); await page.tap(sel); await wait(250); },
    txt: (sel) => page.$eval(sel, (x) => x.textContent.replace(/\s+/g, ' ').trim()).catch(() => ''),
    visible: (sel) => page.$eval(sel, (x) => !x.hidden && x.offsetParent !== null).catch(() => false),
    snack: () => page.$eval('#snackbar', (x) => (x.classList.contains('show') ? x.textContent : '')),
    title: () => page.$eval('#dialog-title', (x) => x.textContent.trim()).catch(() => ''),
    dialogOpen: () => page.$eval('#dialog', (x) => !x.hidden),
    files: () => page.evaluate(() => new Promise((ok) => { const r = indexedDB.open('planillas', 1); r.onsuccess = () => { const q = r.result.transaction('files').objectStore('files').getAll(); q.onsuccess = () => ok(q.result); }; })),
    last: () => page.evaluate(() => localStorage.getItem('planillas-ultimo')),
    meta: () => page.evaluate((u) => JSON.parse(localStorage.getItem(`planillas-nube-${u}`) || 'null'), mail ? CUENTAS[mail].uid : ''),
    // Android le pasa un link a la app abierta (appUrlOpen)
    appLink: (url) => page.evaluate((u) => { (window.__capsim?.listeners?.appUrlOpen || []).forEach((f) => f({ url: u })); }, url),
    listeners: () => page.evaluate(() => (window.__capsim?.listeners?.appUrlOpen || []).length),
  };
  d.waitFor = async (fn, ms = 9000) => { const t0 = Date.now(); while (Date.now() - t0 < ms) { if (await fn()) return true; await wait(250); } return false; };
  d.grid = async () => { if (!(await page.$eval('.vb[data-v="tabla"]', (x) => x.classList.contains('on')))) await d.tap('.vb[data-v="tabla"]'); };
  d.goto = async (r) => { await d.grid(); await page.$eval('#name-box', (x) => { x.value = ''; }); await d.tap('#name-box'); await page.keyboard.type(r); await page.keyboard.press('Enter'); await wait(150); };
  d.setCell = async (r, text) => {
    await d.goto(r);
    await d.tap('#formula');
    await page.$eval('#formula', (x) => { x.value = ''; });
    await page.keyboard.type(text); await page.keyboard.press('Enter'); await wait(500);
  };
  d.dialogBtn = async (label) => {
    const ok = await page.$$eval('#dialog-actions button, #dialog-body button', (bs, l) => { const b = bs.find((x) => x.textContent.trim() === l); if (b) b.click(); return !!b; }, label);
    await wait(400); return ok;
  };
  d.closeDialog = async () => { if (await d.dialogOpen()) await d.dialogBtn('Cerrar'); };
  d.filesOpen = async () => { await d.tap('#btn-files'); await wait(400); };
  d.filesClose = async () => { await d.tap('#files-close'); };
  d.fileMenu = async (id, label) => {
    await page.$eval(`#file-list .file-item[data-id="${id}"] .file-more`, (b) => b.click());
    await wait(300);
    return page.$$eval('#menu-items button', (bs, l) => { const b = bs.find((x) => x.textContent.trim() === l); if (b) b.click(); return !!b; }, label);
  };
  return d;
}

await fsApi('reset', {});

// ---------- 1. Lucho (web) arma una planilla y la sube ----------
const L = await device('L', L_MAIL);
await L.setCell('A1', 'Producto'); await L.setCell('A2', 'Yerba');
const id = (await L.files())[0].id;
await L.filesOpen(); await L.fileMenu(id, 'Subir a mi cuenta'); await L.filesClose();
check('L: la planilla está en su cuenta', await L.waitFor(async () => (await sheet(id))?.ver >= 1 && (await L.meta())?.[id]?.d === false));
const LINK = `https://luchorcompartidos.github.io/planillas/#/planilla/${id}?o=u1`;
check('L (web): sin listeners de App Links', (await L.listeners()) === 0);

// ---------- 2. Ana toca el link: Android abre el APK con el link (sin acceso) ----------
const A = await device('A', A_MAIL, { nativo: true, launchUrl: LINK });
check('A (APK): la app quedó como nativa', await A.page.evaluate(() => document.documentElement.classList.contains('native')));
check('A: «No tenés acceso a esta planilla»', await A.waitFor(async () => (await A.title()) === 'No tenés acceso a esta planilla'), await A.title());
await A.shot('1-sin-acceso');
await A.dialogBtn('Pedir acceso');
check('nube: pedido de Ana', await A.waitFor(async () => (await reqs()).some((r) => r.id === `${id}_u2` && r.owner === 'u1')), JSON.stringify(await reqs()));
check('A: el link ya no queda pendiente', await A.waitFor(async () => !(await A.page.evaluate(() => localStorage.getItem('planillas-link')))));

// ---------- 3. Lucho le da acceso ----------
check('L: banda de pedido', await L.waitFor(async () => (await L.visible('#requests-banner'))));
await L.tap('#requests-action');
await L.page.$eval('#req-body [data-req-si]', (b) => b.click());
check('nube: Ana es miembro', await L.waitFor(async () => (await sheet(id)).memberIds.includes('u2')));
await L.closeDialog();
check('A: la planilla llegó', await A.waitFor(async () => (await A.files()).some((f) => f.id === id)));
await wait(800);

// ---------- 4. Con la app abierta en otra planilla, Ana toca de nuevo el link (appUrlOpen) ----------
await A.closeDialog();
check('A: sigue en su otra planilla', (await A.last()) !== id, String(await A.last()));
check('A: hay un listener de appUrlOpen', (await A.listeners()) >= 1, String(await A.listeners()));
await wait(2200); // el mismo link dentro de los 2 s del anterior se descarta (arranque + appUrlOpen)
await A.appLink(LINK); await A.appLink(LINK); // dos veces seguidas: se toma una sola vez
check('A: el link abre la planilla en la app', await A.waitFor(async () => (await A.last()) === id && !(await A.dialogOpen())), `${await A.title()} / ${await A.last()}`);
await A.shot('2-abierta');

// ---------- 5. Link sin #/planilla (por ejemplo «Continuar» de un correo de la cuenta): solo abre la app ----------
await wait(2200);
await A.appLink('https://luchorcompartidos.github.io/planillas/');
await wait(800);
check('A: link sin planilla → ni diálogo ni aviso', !(await A.dialogOpen()) && !(await A.snack()), `${await A.title()} / ${await A.snack()}`);
check('A: link sin planilla → nada pendiente', !(await A.page.evaluate(() => localStorage.getItem('planillas-link'))));
// Link de otra app (no es de Planillas): no se toma
await A.appLink('https://luchorcompartidos.github.io/notas/#/nota/x?o=u1');
await wait(600);
check('A: link de ANote → ignorado', !(await A.dialogOpen()) && !(await A.page.evaluate(() => localStorage.getItem('planillas-link'))));

// ---------- 6. APK sin sesión abierto desde el link ----------
const S = await device('S', '', { nativo: true, launchUrl: LINK });
check('S: «Planilla compartida» (pide iniciar sesión)', await S.waitFor(async () => (await S.title()) === 'Planilla compartida'), await S.title());
check('S: el link queda guardado', (await S.page.evaluate(() => JSON.parse(localStorage.getItem('planillas-link') || 'null')?.id)) === id);
await S.shot('3-sin-sesion');

check('sin errores de página', !errs.length, errs.join(' | '));
await browser.close();
console.log(mal ? `\n${mal} punto(s) MAL` : '\nTodo OK');
process.exit(mal ? 1 : 0);

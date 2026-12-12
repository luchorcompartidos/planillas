// Prueba del aviso de versión nueva en la web (v0.3.0, estándar «Actualización según la plataforma»).
// Uso: bash pruebas/app/armar.sh  →  node pruebas/app/actualizar-30.mjs
// La API de GitHub se responde desde la prueba (la app armada es la 0.0.4-prueba).
import { createRequire } from 'node:module';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const URL0 = 'http://localhost:8765/';
let ok = 0; let mal = 0;
const check = (c, m) => { if (c) { ok++; console.log('  OK ', m); } else { mal++; console.log('  MAL', m); } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
let tag = 'v0.0.4'; let consultas = 0;
async function nueva() {
  const page = await browser.newPage();
  await page.setViewport({ width: 360, height: 740 });
  await page.setRequestInterception(true);
  page.on('request', (req) => {
    const u = req.url();
    if (u.startsWith('https://api.github.com/repos/luchorcompartidos/planillas/releases/latest')) {
      consultas++;
      req.respond({ status: 200, contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' },
        body: JSON.stringify({ tag_name: tag, html_url: 'https://github.com/x', published_at: '2026-12-12T00:00:00Z', assets: [] }) });
    } else if (u.startsWith('http://localhost')) req.continue();
    else req.respond({ status: 404, body: '' });
  });
  return page;
}
const banner = (page) => page.evaluate(() => ({ hidden: document.getElementById('update-banner').hidden, text: document.getElementById('update-text').textContent, btn: document.getElementById('update-action').textContent }));

// 1. Al día: sin aviso
let page = await nueva();
await page.goto(URL0, { waitUntil: 'load' }); await sleep(1500);
check((await banner(page)).hidden, 'con la misma versión no hay aviso');
check(consultas >= 1, 'consulta al abrir');
await page.close();

// 2. Copia vieja recién abierta y sin tocar: recarga sola una vez (con ?v=, que después se saca) y queda el aviso
tag = 'v9.9.9';
page = await nueva();
let navs = 0; page.on('framenavigated', (f) => { if (f === page.mainFrame()) navs++; });
await page.goto(URL0, { waitUntil: 'load' }); await sleep(3000);
check(navs >= 2, `recargó sola (navegaciones: ${navs})`);
check(!(await page.evaluate(() => location.search)).includes('v='), 'la marca ?v= no queda en la dirección');
let b = await banner(page);
check(!b.hidden && /Hay una versión nueva \(v9\.9\.9\), recargá\./.test(b.text) && b.btn === 'Recargar', `después, el aviso: «${b.text}» [${b.btn}]`);
const navs0 = navs; await sleep(1500);
check(navs === navs0, 'no recarga dos veces por la misma versión');

// 3. Recargar desde el aviso
await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.click('#update-action')]);
check(true, 'el botón Recargar recarga');
await page.close();

// 4. Ya tocada: no recarga sola; «Buscar una versión nueva ahora» avisa
tag = 'v0.0.4';
page = await nueva();
await page.goto(URL0, { waitUntil: 'load' }); await sleep(1200);
await page.mouse.click(180, 400); // tocar algo
tag = 'v9.9.10'; navs = 0; page.on('framenavigated', (f) => { if (f === page.mainFrame()) navs++; });
await page.click('#btn-version'); await sleep(300);
check(await page.$('#ver-upd-now') !== null, 'el diálogo de la versión tiene «Buscar una versión nueva ahora»');
check(await page.$('#ver-upd-mode') === null, 'en la web no aparece la opción de bajar sola (es del APK)');
await page.click('#ver-upd-now'); await sleep(1500);
b = await banner(page);
check(navs === 0, 'ya tocada: no recarga sola');
check(!b.hidden && b.text.includes('v9.9.10'), `aviso con la versión nueva: «${b.text}»`);
const snack = await page.evaluate(() => document.getElementById('snack-text').textContent);
check(/v9\.9\.10/.test(snack), `aviso de abajo: «${snack}»`);
await page.screenshot({ path: '/tmp/act30-aviso.png' });

// 5. Web instalada: el texto dice cerrar y volver a abrir
await page.emulateMediaFeatures([{ name: 'display-mode', value: 'standalone' }]).catch(() => {});
const inst = await page.evaluate(() => matchMedia('(display-mode: standalone)').matches);
if (inst) {
  tag = 'v9.9.11';
  await page.click('#btn-version'); await sleep(300); await page.click('#ver-upd-now'); await sleep(1500);
  b = await banner(page);
  check(/tocá Recargar \(o cerrá y volvé a abrir la app\)/.test(b.text), `web instalada: «${b.text}»`);
} else console.log('  (sin emular display-mode: standalone; se saltea el texto de la web instalada)');

await browser.close();
console.log(`Actualizar (v0.3.0): ${ok} OK, ${mal} MAL`);
process.exit(mal ? 1 : 0);

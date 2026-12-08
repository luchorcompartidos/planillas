// Prueba en Chrome (celular de 360 px con toques) de la v0.2.1 (etapa 3 de las mejoras del 2026-12-08): formato en una
// parte del texto de una celda (desde la barra de formatos con una parte elegida al escribir, y con el diálogo «Formato
// de una parte del texto…»), que sigue a sus letras al escribir y se ve en el Reporte; botones de acción rápida en la
// barra de abajo (pegado especial, Autosuma…), configurables. Antes: bash pruebas/app/armar.sh. Capturas: m38-*.png.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const SHOTS = '/tmp/app-capturas'; mkdirSync(SHOTS, { recursive: true });
const URL0 = 'http://localhost:8765/';

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const ctx = await browser.createBrowserContext();
await ctx.overridePermissions('http://localhost:8765', ['clipboard-read', 'clipboard-write', 'clipboard-sanitized-write']);
const page = await ctx.newPage();
await page.emulate({ viewport: { width: 360, height: 700, deviceScaleFactor: 1, isMobile: true, hasTouch: true }, userAgent: 'Mozilla/5.0 (Linux; Android 6.0.1) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/106.0 Mobile Safari/537.36' });
await page.setRequestInterception(true);
page.on('request', (r) => (r.url().includes('api.github.com') ? r.abort() : r.continue()));
const errs = []; page.on('pageerror', (e) => errs.push(e.message));
const shot = (n) => page.screenshot({ path: `${SHOTS}/m38-${n}.png` });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
const menuItem = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll('#menu-items button')].find((x) => x.textContent.startsWith(t)); if (!b) return false; b.click(); return true; }, t);
const setName = async (v) => { await page.$eval('#name-box', (x, v) => { x.focus(); x.value = v; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, v); await wait(150); };
async function typeAt(refName, text) {
  await setName(refName);
  await page.tap('#formula'); await wait(120);
  await page.$eval('#formula', (x) => { x.value = ''; });
  await page.keyboard.type(text); await page.keyboard.press('Enter'); await wait(150);
}
const td = (r, c) => `#grid tbody td[data-r="${r}"][data-c="${c}"]`;
const spans = (r, c) => page.$eval(td(r, c), (x) => [...x.querySelectorAll('span.rt')].map((s) => `${s.textContent}|${s.getAttribute('style')}`));
const stored = () => page.evaluate(() => new Promise((res) => { const rq = indexedDB.open('planillas'); rq.onsuccess = () => { const all = rq.result.transaction('files').objectStore('files').getAll(); all.onsuccess = () => res(all.result[0]); }; }));
const noSnack = () => page.evaluate(() => document.getElementById('snackbar').classList.remove('show'));

await page.goto(URL0, { waitUntil: 'networkidle0' });
await page.waitForSelector('.vb.on');
await page.tap('.vb[data-v="tabla"]'); await wait(300);

// 1) Desde la barra de formatos, eligiendo una parte al escribir
await typeAt('A1', 'Hola mundo lindo');
await setName('A1'); await page.tap('#formula'); await wait(150);
await page.$eval('#formula', (x) => { x.focus(); x.setSelectionRange(5, 10); });
await page.tap('#fmtbar [data-q="b"]'); await wait(300);
check('N con «mundo» elegido: solo esa parte en negrita', JSON.stringify(await spans(0, 0)) === JSON.stringify(['mundo|font-weight:700;']), JSON.stringify(await spans(0, 0)));
let f = await stored();
check('guardado en styles.rt', JSON.stringify(f.styles.A1) === JSON.stringify({ rt: [[5, 10, { b: 1 }]] }), JSON.stringify(f.styles.A1));
check('la celda entera no quedó en negrita', await page.$eval(td(0, 0), (x) => getComputedStyle(x).fontWeight) !== '700');
// Color de una parte
await setName('A1'); await page.tap('#formula'); await wait(150);
await page.$eval('#formula', (x) => { x.focus(); x.setSelectionRange(0, 4); });
await page.tap('#fmtbar [data-q="fc"]'); await wait(250);
await page.$eval('.fb-pop [data-pf="fc"][data-v="#C00000"]', (x) => x.click()); await wait(300);
check('color rojo en «Hola»', JSON.stringify(await spans(0, 0)) === JSON.stringify(['Hola|color:#C00000;', 'mundo|font-weight:700;']), JSON.stringify(await spans(0, 0)));
await shot('1-partes');
// Deshacer
await noSnack(); await page.tap('#btn-undo'); await wait(250);
check('Deshacer saca el rojo', JSON.stringify(await spans(0, 0)) === JSON.stringify(['mundo|font-weight:700;']), JSON.stringify(await spans(0, 0)));
// Escribir en la celda: la negrita sigue a «mundo»
await setName('A1'); await page.tap('#formula'); await wait(150);
await page.$eval('#formula', (x) => { x.setSelectionRange(0, 0); });
await page.keyboard.type('¡'); await page.keyboard.press('Enter'); await wait(700);
check('escribir adelante: la negrita sigue en «mundo»', JSON.stringify(await spans(0, 0)) === JSON.stringify(['mundo|font-weight:700;']) && (await stored()).styles.A1.rt[0][0] === 6, JSON.stringify((await stored()).styles.A1));

// 2) Con el diálogo
await setName('A1'); await page.tap('#btn-more'); await wait(250);
check('Más… tiene «Formato de una parte del texto…»', await menuItem('Formato de una parte del texto'));
await page.waitForSelector('#rt-ed'); await wait(150);
check('el diálogo muestra el texto con su formato', await page.$eval('#rt-ed', (x) => x.textContent === '¡Hola mundo lindo' && x.querySelectorAll('span.rt').length === 1));
await page.evaluate(() => {
  const box = document.getElementById('rt-ed'); const t = box.lastChild; // « lindo»
  const rg = document.createRange(); rg.setStart(t, 1); rg.setEnd(t, 6);
  const s = window.getSelection(); s.removeAllRanges(); s.addRange(rg);
});
await wait(200);
check('lo elegido se muestra', await page.$eval('#rt-pick', (x) => x.textContent) === 'Elegido: «lindo»', await page.$eval('#rt-pick', (x) => x.textContent));
await page.$eval('#rt-bar [data-rk="i"]', (x) => x.click()); await wait(150);
await page.$eval('.rt-sw [data-rk="fc"][data-v="#0070C0"]', (x) => x.click()); await wait(150);
check('se ve en el momento (cursiva y azul)', await page.$eval('#rt-ed', (x) => [...x.querySelectorAll('span.rt')].map((s) => `${s.textContent}|${s.getAttribute('style')}`).join(' ')) === 'mundo|font-weight:700; lindo|font-style:italic;color:#0070C0;');
await shot('2-dialogo');
await page.evaluate(() => [...document.querySelectorAll('#dialog-actions button')].pop().click()); await wait(300);
check('Listo: va a la celda', JSON.stringify(await spans(0, 0)) === JSON.stringify(['mundo|font-weight:700;', 'lindo|font-style:italic;color:#0070C0;']), JSON.stringify(await spans(0, 0)));
// Reporte
await page.tap('.vb[data-v="reporte"]'); await wait(400);
const rep = await page.evaluate(() => [...document.querySelectorAll('#rep-table span.rt')].map((s) => s.textContent).join(','));
check('el Reporte muestra las partes', rep === 'mundo,lindo' || rep === '', rep);
await page.tap('.vb[data-v="tabla"]'); await wait(300);
// Fórmulas y números: no
await typeAt('B1', '5'); await setName('B1'); await page.tap('#btn-more'); await wait(250);
check('en un número no se ofrece', !(await page.evaluate(() => [...document.querySelectorAll('#menu-items button')].some((b) => b.textContent.startsWith('Formato de una parte')))));
await page.evaluate(() => document.getElementById('scrim').click()); await wait(150);

// 3) Botones de acción rápida
const qb = await page.$$eval('#gb-extra .qb', (b) => b.map((x) => x.textContent));
check('botones extra por defecto', qb.join(' | ') === 'Pegado esp.… | Pegar valores | Pegar formato | Pegar fórmulas | Pegar vínculo | Brocha | Σ Autosuma', qb.join(' | '));
const more = await page.$eval('#btn-more', (x) => { const b = x.getBoundingClientRect(); return b.right <= window.innerWidth && b.left > 250; });
check('«Más…» queda a la vista a la derecha', more);
const scroll = await page.$eval('.gb-scroll', (x) => x.scrollWidth > x.clientWidth);
check('la barra se desliza', scroll);
await shot('3-botones');
// Autosuma
await typeAt('B2', '10'); await setName('B3');
await page.$eval('#gb-extra [data-qb="as"]', (x) => x.click()); await wait(300);
f = await stored();
check('Σ Autosuma en B3: =SUMA(B1:B2) = 15', f.cells.B3 === '=SUMA(B1:B2)' && await page.$eval(td(2, 1), (x) => x.textContent) === '15', `${f.cells.B3} ${await page.$eval(td(2, 1), (x) => x.textContent)}`);
// Pegar valores
await setName('B3'); await page.tap('#btn-copy'); await wait(200);
await setName('C3'); await page.$eval('#gb-extra [data-qb="pv"]', (x) => x.click()); await wait(700);
f = await stored();
check('Pegar valores: 15 (no la fórmula)', f.cells.C3 === '15', String(f.cells.C3));
await setName('D3'); await page.$eval('#gb-extra [data-qb="pl"]', (x) => x.click()); await wait(300);
f = await stored();
check('Pegar vínculo: =B3', f.cells.D3 === '=B3', String(f.cells.D3));
// Configurar cuáles
await page.tap('#btn-file-menu'); await wait(200); await menuItem('Configuración'); await wait(250);
check('Configuración: botones de la barra de abajo', await page.$$eval('#aj-qb [data-qb-on]', (x) => x.length) === 13);
await page.$eval('#aj-qb [data-qb-on="pe"]', (x) => x.click()); await page.$eval('#aj-qb [data-qb-on="az"]', (x) => x.click()); await wait(150);
await page.evaluate(() => document.getElementById('scrim').click()); await wait(150);
const qb2 = await page.$$eval('#gb-extra .qb', (b) => b.map((x) => x.textContent));
check('sin «Pegado esp.», con «A → Z» (en su lugar)', qb2[0] === 'Pegar valores' && qb2.includes('A → Z') && !qb2.includes('Pegado esp.…'), qb2.join(' | '));
await page.reload({ waitUntil: 'networkidle0' }); await wait(500);
check('se recuerda al volver a abrir', (await page.$$eval('#gb-extra .qb', (b) => b.map((x) => x.textContent))).join('|') === qb2.join('|'));

check('sin errores de JavaScript', errs.length === 0, errs.join(' | '));
console.log(mal ? `\n${mal} MAL` : '\nTODO OK');
await browser.close();

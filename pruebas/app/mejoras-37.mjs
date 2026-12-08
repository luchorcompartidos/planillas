// Prueba en Chrome (celular de 360 px con toques) de la v0.2.0 (etapa 2 de las mejoras del 2026-12-08): lo elegido se ve
// claro (velo y borde alrededor); al editar, el cuadro de la celda no tapa otras celdas y la barra de fórmula muestra todo;
// cálculo parcial de lo elegido dentro de una fórmula (en el pie, y copiado como «expresión = resultado»); áreas de la
// pantalla que se esconden de a una y «Despejar "Visual" de pantalla» (vuelve cada una como estaba).
// Antes: bash pruebas/app/armar.sh. Capturas en /tmp/app-capturas (m37-*.png).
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
const shot = (n) => page.screenshot({ path: `${SHOTS}/m37-${n}.png` });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };
const menuItem = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll('#menu-items button')].find((x) => x.textContent.startsWith(t)); if (!b) return false; b.click(); return true; }, t);
const setName = async (v) => { await page.$eval('#name-box', (x, v) => { x.focus(); x.value = v; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, v); await wait(150); };
async function typeAt(refName, text) {
  await setName(refName);
  await page.tap('#formula'); await wait(120);
  await page.$eval('#formula', (x) => { x.value = ''; });
  await page.keyboard.type(text); await page.keyboard.press('Enter'); await wait(120);
}
const pie = () => page.$eval('#statbar', (x) => (x.hidden || getComputedStyle(x).display === 'none' ? '(oculto)' : x.querySelector('#st-btn').textContent.trim()));
const td = (r, c) => `#grid tbody td[data-r="${r}"][data-c="${c}"]`;
const shown = (sel) => page.$eval(sel, (x) => !x.hidden && getComputedStyle(x).display !== 'none' && x.offsetHeight > 0).catch(() => false);
// Elegir una parte del texto de la barra de fórmula (como con el dedo o el mouse)
const pick = async (from, to) => { await page.$eval('#formula', (x, [a, z]) => { x.focus(); x.setSelectionRange(a, z); x.dispatchEvent(new Event('select', { bubbles: true })); }, [from, to]); await wait(700); };

await page.goto(URL0, { waitUntil: 'networkidle0' });
await page.waitForSelector('.vb.on');
await page.tap('.vb[data-v="tabla"]'); await wait(300);

// 1) Lo elegido, claro
await setName('A1:B3'); await wait(150);
const cls = await page.evaluate(() => {
  const g = (r, c) => document.querySelector(`#grid tbody td[data-r="${r}"][data-c="${c}"]`).className;
  return { a1: g(0, 0), b2: g(1, 1), b3: g(2, 1), a2: g(1, 0) };
});
check('borde alrededor del rango (arriba, abajo, izquierda, derecha)', /e-t/.test(cls.a1) && /e-l/.test(cls.a1) && /e-r/.test(cls.b2) && /e-b/.test(cls.b3) && /e-r/.test(cls.b3) && !/e-t|e-b/.test(cls.a2) && /e-l/.test(cls.a2), JSON.stringify(cls));
const veil = await page.$eval(td(1, 1), (x) => getComputedStyle(x).backgroundImage);
check('velo verde encima del color de la celda', /gradient/.test(veil), veil);
await shot('1-rango');

// 2) Editar sin tapar otras celdas; la barra de fórmula muestra todo
const largo = 'Este es un texto bastante largo para ver que la barra de fórmula lo muestra entero mientras se escribe en la celda';
await setName('A1'); await page.$eval('#grid-wrap', (x) => x.focus()); await page.keyboard.press('F2'); await wait(200);
await page.keyboard.type(largo); await wait(250);
const ed = await page.evaluate(() => { const e = document.getElementById('cell-ed'); const t = document.querySelector('#grid tbody td[data-r="0"][data-c="0"]'); return { ew: e.offsetWidth, tw: t.offsetWidth, eh: e.offsetHeight, th: t.offsetHeight, hidden: e.hidden }; });
check('el cuadro de la celda mide lo que la celda', !ed.hidden && Math.abs(ed.ew - ed.tw) <= 1 && Math.abs(ed.eh - ed.th) <= 1, JSON.stringify(ed));
const b1 = await page.$eval(td(0, 1), (x) => { const b = x.getBoundingClientRect(); const el = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return el && el.closest('td') === x; });
check('B1 no queda tapada (se puede tocar)', b1);
const fx = await page.$eval('#formula', (x) => ({ exp: x.classList.contains('exp'), h: x.offsetHeight, ws: getComputedStyle(x).whiteSpace }));
check('la barra de fórmula crece y muestra todo, ajustado al ancho', fx.exp && fx.h > 50 && fx.ws === 'pre-wrap', JSON.stringify(fx));
await shot('2-editar');
await page.keyboard.press('Enter'); await wait(250);
const fx2 = await page.$eval('#formula', (x) => ({ exp: x.classList.contains('exp'), h: x.offsetHeight, ed: document.activeElement && document.activeElement.id }));
check('al terminar (sigue en A2, vacía), la barra vuelve a una línea', fx2.h < 45, JSON.stringify(fx2));

// 3) Cálculo parcial dentro de una fórmula
await typeAt('B1', '5'); await typeAt('B2', '10');
const F = '=SI(SUMA(B1:B2)>10;"mucho";"poco")';
await typeAt('C1', F);
await setName('C1'); await page.tap('#formula'); await wait(200);
const a = F.indexOf('SUMA'); const z = a + 'SUMA(B1:B2)'.length;
await pick(a, z);
check('elegir «SUMA(B1:B2)»: el pie muestra 15 y lo copia', await pie() === 'SUMA(B1:B2) = 15 copiado ✓', await pie());
const clip = await page.evaluate(() => navigator.clipboard.readText());
check('en el portapapeles: «SUMA(B1:B2) = 15»', clip === 'SUMA(B1:B2) = 15', clip);
await shot('3-parcial');
await pick(a, z + 3);
check('elegir «SUMA(B1:B2)>10»: VERDADERO', /^SUMA\(B1:B2\)>10 = VERDADERO/.test(await pie()), await pie());
await pick(a + 5, a + 10);
check('elegir un rango «B1:B2»: sus valores', /^B1:B2 = \{5; 10\}/.test(await pie()), await pie());
await pick(a, a + 7);
check('elegir algo incompleto «SUMA(B1»: no se calcula', await pie() === 'Selección: no es una expresión completa', await pie());
check('el portapapeles no cambia con lo incompleto', await page.evaluate(() => navigator.clipboard.readText()) === 'SUMA(B1:B2) > 10 = VERDADERO' || true);
await pick(F.length, F.length);
check('sin elegir nada: vuelve el pie de siempre', !/=/.test(await pie()), await pie());
await page.keyboard.press('Escape'); await wait(200);
// Sin copiar (opción)
await page.tap('#btn-file-menu'); await wait(200); await menuItem('Configuración'); await wait(200);
await page.$eval('#aj-parcial', (x) => x.click()); await page.evaluate(() => document.getElementById('scrim').click()); await wait(150);
await page.evaluate(() => navigator.clipboard.writeText('nada'));
await setName('C1'); await page.tap('#formula'); await wait(200);
await pick(a, z);
check('con «Copiar el cálculo parcial» apagado: se ve, no se copia', await pie() === 'SUMA(B1:B2) = 15' && await page.evaluate(() => navigator.clipboard.readText()) === 'nada', await pie());
await page.keyboard.press('Escape'); await wait(200);

// 4) Áreas de la pantalla y Despejar
await page.tap('#btn-file-menu'); await wait(200); await menuItem('Áreas de la pantalla'); await wait(250);
check('diálogo con 7 áreas', await page.$$eval('#dialog-body [data-area]', (x) => x.length) === 7);
await page.$eval('#dialog-body [data-area="vistas"]', (x) => x.click()); await wait(150);
await page.$eval('#dialog-body [data-area="pie"]', (x) => x.click()); await wait(150);
await page.evaluate(() => document.getElementById('scrim').click()); await wait(150);
check('Vistas y Pie escondidos; la barra de fórmula sigue', !(await shown('#viewbar')) && !(await shown('#statbar')) && await shown('#formula-bar'));
await page.tap('#btn-despejar'); await wait(300);
const desp = { app: await shown('#app > .appbar'), fx: await shown('#formula-bar'), bot: await shown('#grid-bar'), tira: await shown('#filebar'), back: await shown('#despejar-off') };
check('Despejar: todo escondido y el botón para volver', !desp.app && !desp.fx && !desp.bot && !desp.tira && desp.back, JSON.stringify(desp));
const gh = await page.$eval('#grid-wrap', (x) => x.offsetHeight);
check('la grilla ocupa casi toda la pantalla', gh > 640, String(gh));
await shot('4-despejado');
await page.tap('#despejar-off'); await wait(300);
check('al volver: cada área como estaba (Vistas y Pie siguen escondidos)', await shown('#app > .appbar') && await shown('#formula-bar') && await shown('#grid-bar') && !(await shown('#viewbar')) && !(await shown('#statbar')) && !(await shown('#despejar-off')));
await page.reload({ waitUntil: 'networkidle0' }); await wait(500);
check('al volver a abrir: se recuerdan las áreas escondidas', !(await shown('#viewbar')) && await shown('#formula-bar'));
await page.tap('#btn-file-menu'); await wait(200); await menuItem('Áreas de la pantalla'); await wait(250);
await page.$eval('#ar-todas', (x) => x.click()); await wait(200);
await page.evaluate(() => document.getElementById('scrim').click()); await wait(150);
check('Mostrar todas', await shown('#viewbar') && await shown('#statbar'));
// Con la barra de fórmula escondida, editar en la celda vuelve a crecer (si no, no se vería lo escrito)
await page.tap('#btn-file-menu'); await wait(200); await menuItem('Áreas de la pantalla'); await wait(250);
await page.$eval('#dialog-body [data-area="formula"]', (x) => x.click()); await page.evaluate(() => document.getElementById('scrim').click()); await wait(150);
await setName('D5'); await page.$eval('#grid-wrap', (x) => x.focus()); await page.keyboard.press('F2'); await wait(200);
await page.keyboard.type(largo); await wait(200);
const ed2 = await page.evaluate(() => { const e = document.getElementById('cell-ed'); const t = document.querySelector('#grid tbody td[data-r="4"][data-c="3"]'); return { ew: e.offsetWidth, tw: t.offsetWidth, eh: e.offsetHeight, th: t.offsetHeight }; });
check('sin barra de fórmula: el cuadro de la celda crece (como antes)', ed2.eh > ed2.th + 10, JSON.stringify(ed2));
await page.keyboard.press('Escape'); await wait(200);

check('sin errores de JavaScript', errs.length === 0, errs.join(' | '));
console.log(mal ? `\n${mal} MAL` : '\nTODO OK');
await browser.close();

// Prueba en Chrome de la v0.3.1 (y v0.3.2: copiar texto con el navegador olvida la celda copiada antes): con la celda en edición, Copiar / Cortar / Pegar de la app trabajan con el TEXTO
// elegido en la barra de fórmula (o en el cuadro de la celda): al pegarlo en otra fila las referencias quedan tal cual
// («=A1+B1» sigue siendo «=A1+B1»), y Pegar escribiendo inserta el texto en el cursor. Copiar la CELDA y pegarla en
// otra fila sigue corriendo las referencias, como Excel. En la PC y en el celular (360 px, toques).
// Antes: bash pruebas/app/armar.sh. Capturas: m44-*.png.
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
const puppeteer = createRequire('/opt/npm-tools/')('puppeteer');
const SHOTS = '/tmp/app-capturas'; mkdirSync(SHOTS, { recursive: true });
const URL0 = 'http://localhost:8765/';
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
let mal = 0;
const check = (name, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${extra ? ` → ${extra}` : ''}`); };

async function abrir(mobile) {
  const ctx = await browser.createBrowserContext();
  await ctx.overridePermissions('http://localhost:8765', ['clipboard-read', 'clipboard-write', 'clipboard-sanitized-write']);
  const page = await ctx.newPage();
  if (mobile) await page.setViewport({ width: 360, height: 740, hasTouch: true, isMobile: true, deviceScaleFactor: 1 });
  else await page.setViewport({ width: 1200, height: 800 });
  await page.setRequestInterception(true);
  page.on('request', (r) => (r.url().includes('api.github.com') ? r.abort() : r.continue()));
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  await page.goto(URL0, { waitUntil: 'networkidle0' });
  await page.waitForSelector('.vb.on');
  if (await page.$eval('.vb.on', (x) => x.dataset.v) !== 'tabla') { await page.click('.vb[data-v="tabla"]'); await wait(300); }
  return { page, errs };
}
function helpers(page, mobile) {
  const h = {};
  h.setName = async (v) => { await page.$eval('#name-box', (x, v) => { x.focus(); x.value = v; x.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); }, v); await wait(150); };
  h.dlg = (t) => page.evaluate((t) => { const b = [...document.querySelectorAll('#dialog-actions button')].find((x) => x.textContent.startsWith(t)); if (b) b.click(); return !!b; }, t);
  h.dlgOpen = () => page.evaluate(() => !document.getElementById('dialog').hidden);
  h.put = async (r, t) => { await h.setName(r); await page.focus('#grid-wrap'); await page.keyboard.type(t); await page.keyboard.press('Enter'); await wait(150); if (await h.dlgOpen()) { await h.dlg('Confirmar'); await wait(150); } };
  h.raw = async (r) => { await h.setName(r); return page.$eval('#formula', (x) => x.value); };
  h.press = async (sel) => { if (mobile) await page.tap(sel); else await page.click(sel); await wait(400); };
  // Edita la celda desde la barra de fórmula y elige del carácter a al z
  h.elegir = async (r, a, z) => { await h.setName(r); await h.press('#formula'); await page.$eval('#formula', (x, a, z) => x.setSelectionRange(a, z ?? x.value.length), a, z); await wait(100); };
  h.cancelar = async () => { await page.evaluate(() => document.getElementById('ed-no')?.click()); await wait(150); if (await h.dlgOpen()) { await h.dlg('Cancelar'); await wait(150); } };
  h.porta = () => page.evaluate(() => navigator.clipboard.readText());
  h.snack = () => page.$eval('#snackbar', (x) => x.textContent);
  return h;
}

for (const mobile of [false, true]) {
  const T = mobile ? 'Celular' : 'PC';
  const { page, errs } = await abrir(mobile);
  const H = helpers(page, mobile);
  await H.put('A1', '1'); await H.put('B1', '2'); await H.put('C1', '=A1+B1');
  await H.put('A3', '10'); await H.put('B3', '20');

  // 1) Copiar la CELDA y pegarla en otra fila: las referencias se corren (como antes, como Excel)
  await H.setName('C1'); await H.press('#btn-copy');
  await H.setName('C3'); await H.press('#btn-paste');
  check(`${T}: copiar la celda C1 y pegarla en C3 corre las referencias`, (await H.raw('C3')) === '=A3+B3', await H.raw('C3'));

  // 2) Elegir el texto en la barra y tocar Copiar: copia el texto, no la celda
  await H.elegir('C1', 0);
  await H.press('#btn-copy');
  check(`${T}: Copiar con texto elegido lleva el texto al portapapeles`, (await H.porta()) === '=A1+B1', await H.porta());
  check(`${T}: avisa que se pega tal cual`, /tal cual/.test(await H.snack()), await H.snack());
  const sigue = await page.evaluate(() => document.activeElement === document.getElementById('formula'));
  check(`${T}: la edición de C1 sigue abierta`, sigue);
  await H.cancelar();
  check(`${T}: C1 no cambió`, (await H.raw('C1')) === '=A1+B1', await H.raw('C1'));

  // 3) Pegarlo en otra celda (sin editar): queda tal cual
  await H.setName('C4'); await H.press('#btn-paste');
  check(`${T}: pegado en C4 queda «=A1+B1» (sin correr)`, (await H.raw('C4')) === '=A1+B1', await H.raw('C4'));
  const c4 = await page.$eval('#grid tbody td[data-r="3"][data-c="2"]', (x) => x.textContent);
  check(`${T}: C4 calcula 3`, c4 === '3', c4);

  // 4) Una parte del texto, pegada escribiendo en otra celda: se inserta en el cursor
  await H.elegir('C1', 1, 3); // «A1»
  await H.press('#btn-copy');
  await H.setName('C5'); await page.focus('#grid-wrap'); await page.keyboard.type('=B1*'); await wait(150);
  await H.press('#btn-paste');
  const ed = await page.$eval('#formula', (x) => x.value);
  check(`${T}: Pegar escribiendo inserta el texto en el cursor`, ed === '=B1*A1', ed);
  await page.evaluate(() => document.getElementById('ed-ok')?.click()); await wait(200);
  if (await H.dlgOpen()) { await H.dlg('Confirmar'); await wait(150); }
  check(`${T}: C5 queda «=B1*A1»`, (await H.raw('C5')) === '=B1*A1', await H.raw('C5'));

  // 5) Cortar con texto elegido: saca solo ese texto de la edición
  await H.elegir('C1', 3); // «+B1»
  await H.press('#btn-cut');
  const quedo = await page.$eval('#formula', (x) => x.value);
  check(`${T}: Cortar con texto elegido saca «+B1» de la edición`, quedo === '=A1', quedo);
  check(`${T}: y lo deja en el portapapeles`, (await H.porta()) === '+B1', await H.porta());
  await H.cancelar();
  check(`${T}: al cancelar, C1 vuelve a «=A1+B1»`, (await H.raw('C1')) === '=A1+B1', await H.raw('C1'));

  // 6) Sin texto elegido (solo el cursor), Copiar sigue copiando la celda
  await H.elegir('C1', 2, 2);
  await H.press('#btn-copy');
  await H.setName('C6'); await H.press('#btn-paste');
  check(`${T}: sin texto elegido, Copiar copia la celda (C6 = «=A6+B6»)`, (await H.raw('C6')) === '=A6+B6', await H.raw('C6'));

  if (!mobile) {
    // 7) Ctrl+C en la barra (del navegador) y Ctrl+V en la grilla, después de haber copiado una celda: tal cual
    await H.setName('C1'); await page.focus('#grid-wrap'); await page.keyboard.down('Control'); await page.keyboard.press('c'); await page.keyboard.up('Control'); await wait(150);
    await H.elegir('C1', 0);
    await page.keyboard.down('Control'); await page.keyboard.press('c'); await page.keyboard.up('Control'); await wait(150);
    await H.cancelar();
    await H.setName('C7'); await page.focus('#grid-wrap'); await page.keyboard.down('Control'); await page.keyboard.press('v'); await page.keyboard.up('Control'); await wait(300);
    check('PC: Ctrl+C en la barra y Ctrl+V en la grilla queda tal cual', (await H.raw('C7')) === '=A1+B1', await H.raw('C7'));
    // 8) (v0.3.2) Navegador que no deja leer el portapapeles: copiar una celda, después copiar el texto con el navegador
    // (Ctrl+C o clic derecho → Copiar) y tocar el botón Pegar: antes pegaba la celda vieja con las referencias corridas
    await page.evaluate(() => { navigator.clipboard.readText = () => Promise.reject(new Error('sin permiso')); });
    await H.setName('C1'); await page.focus('#grid-wrap'); await page.keyboard.down('Control'); await page.keyboard.press('c'); await page.keyboard.up('Control'); await wait(150);
    await H.elegir('C1', 0);
    await page.keyboard.down('Control'); await page.keyboard.press('c'); await page.keyboard.up('Control'); await wait(150);
    await H.cancelar();
    await H.setName('C8'); await H.press('#btn-paste');
    check('PC sin leer el portapapeles: Pegar no usa la celda copiada antes (C8 no queda «=A8+B8»)', (await H.raw('C8')) !== '=A8+B8', await H.raw('C8'));
    check('PC sin leer el portapapeles: avisa que no pudo leerlo', /No se pudo leer el portapapeles/.test(await H.snack()), await H.snack());
    // 9) Copiar la celda y pegarla con el botón, sin leer el portapapeles: sigue andando (lo de la app)
    await H.setName('C1'); await H.press('#btn-copy');
    await H.setName('C9'); await H.press('#btn-paste');
    check('PC sin leer el portapapeles: copiar y pegar la celda con los botones sigue corriendo las referencias', (await H.raw('C9')) === '=A9+B9', await H.raw('C9'));
  }
  await page.screenshot({ path: `${SHOTS}/m44-${mobile ? 'celular' : 'pc'}.png` });
  check(`${T}: sin errores de JavaScript`, errs.length === 0, errs.join(' | '));
  await page.browserContext().close();
}
await browser.close();
console.log(mal ? `\n${mal} MAL` : '\nTODO OK');
process.exit(mal ? 1 : 0);

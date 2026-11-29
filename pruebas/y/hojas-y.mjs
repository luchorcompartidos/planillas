// Varias hojas por archivo (v0.0.27, paso 9 / 3c-3b-1): src/hojas.js (guardado ↔ memoria, nombres) y las hojas en el
// documento Yjs (src/hoja-y.js). Correr con: bash pruebas/y/correr.sh pruebas/y/hojas-y.mjs
import * as HY from '../../src/hoja-y.js';
import { toWork, toStored, hojasOf, countHojas, checkName, nextName, nextOrder } from '../../src/hojas.js';

let mal = 0;
const check = (n, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${n}${extra ? ` → ${extra}` : ''}`); };
const clone = (x) => JSON.parse(JSON.stringify(x));
const canon = (x) => JSON.stringify(x, (k, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) : v));
const sync = (a, b) => { HY.merge(a, HY.stateBytes(b)); HY.merge(b, HY.stateBytes(a)); };
const viaCloud = (y) => HY.fromBytes(HY.fromB64(HY.toB64(HY.stateBytes(y))));
const strip = (f) => { const o = clone(f); delete o.view; (o.hojas || []).forEach((h) => delete h.view); return o; };

// ---------- 1. hojas.js ----------
const uno = { id: 'p', name: 'Gastos', created: 1, updated: 1, rows: 50, cols: 12, cells: { A1: 'Mes' }, styles: {}, colW: {}, rowH: {}, view: 'reporte' };
const w1 = toWork(uno, 'zz');
check('archivo de una hoja: se ve la primera', w1.ha === '0' && w1.cells.A1 === 'Mes' && w1.hojas.length === 1 && w1.hojas[0].n === 'Hoja1');
check('y vuelve igual (sin hn, ho ni hojas)', canon(toStored(w1)) === canon(uno));
check('cantidad de hojas de uno viejo', countHojas(uno) === 1);

const dos = { ...clone(uno), hojas: [{ id: 'h2', n: 'Febrero', o: 1, rows: 50, cols: 12, cells: { A1: 'Día', B2: '5' }, styles: { A1: { b: true } }, colW: {}, rowH: {}, view: 'tabla' }] };
const w2 = toWork(dos, 'h2');
check('se ve la segunda: arriba su contenido', w2.ha === 'h2' && w2.cells.B2 === '5' && w2.view === 'tabla' && w2.styles.A1.b);
check('la primera espera en hojas', w2.hojas[0].id === '0' && w2.hojas[0].cells.A1 === 'Mes' && w2.hojas[0].view === 'reporte');
check('la que se ve no se guarda dos veces', !('cells' in w2.hojas[1]));
w2.cells.C3 = 'nuevo'; w2.view = 'ficha';
const s2 = toStored(w2);
check('al guardar: la primera arriba, la segunda en hojas con lo cambiado', s2.cells.A1 === 'Mes' && !s2.cells.C3 && s2.view === 'reporte' && s2.hojas[0].cells.C3 === 'nuevo' && s2.hojas[0].view === 'ficha' && s2.hojas[0].n === 'Febrero' && !('ha' in s2));
check('ida y vuelta con la primera', canon(toStored(toWork(s2, '0'))) === canon(s2));
check('hoja que no está → la primera', toWork(s2, 'nada').ha === '0');
check('lista en orden', hojasOf(s2).map((h) => h.n).join() === 'Hoja1,Febrero' && hojasOf(w2).map((h) => h.id).join() === '0,h2');
const ren = toWork(s2, 'h2'); ren.hojas[0].n = 'Enero';
check('nombre de la primera → hn', toStored(ren).hn === 'Enero' && hojasOf(toStored(ren))[0].n === 'Enero');
const L = hojasOf(s2);
check('nombre vacío, largo, con : y repetido', !!checkName(L, ' ').error && !!checkName(L, 'x'.repeat(32)).error && !!checkName(L, 'a:b').error && !!checkName(L, 'febrero').error);
check('repetido pero la misma hoja', checkName(L, 'Febrero', 'h2').name === 'Febrero');
check('nombre siguiente y orden', nextName(L) === 'Hoja3' && nextOrder(L) === 2);
check('empate de orden: por id, igual en todos lados', hojasOf({ ...uno, hojas: [{ id: 'b', n: 'B', o: 1 }, { id: 'a', n: 'A', o: 1 }] }).map((h) => h.id).join() === '0,a,b');

// ---------- 2. Yjs ----------
const A = HY.newDoc();
check('archivo de una hoja: nada en hl', HY.applyFile(A, uno) > 0 && A.getMap('hl').size === 0);
const fA = HY.toFile(A);
check('toFile trae hojas vacía', Array.isArray(fA.hojas) && fA.hojas.length === 0 && fA.hn === undefined);
const nA = HY.applyFile(A, s2, uno);
check('agregar una hoja con prev: cambios', nA > 0 && A.getMap('hl').size === 1);
const B = viaCloud(A);
const fB = HY.toFile(B);
check('B baja las dos hojas', fB.cells.A1 === 'Mes' && fB.hojas.length === 1 && fB.hojas[0].cells.C3 === 'nuevo' && fB.hojas[0].styles.A1.b && fB.hojas[0].n === 'Febrero' && fB.hojas[0].rows === 50);
check('mismo contenido (sameContent)', HY.sameContent(B, s2));
check('sin la vista', !fB.view && !fB.hojas[0].view);
const kept = HY.keepViews(clone(fB), s2);
check('keepViews pone la vista de acá en cada hoja', kept.hojas[0].view === 'ficha');

// Sin conexión: A escribe en la hoja 2 y renombra la primera; B escribe en la primera y agrega una tercera
const a1 = clone(s2); a1.hojas[0].cells.D4 = 'de A'; a1.hn = 'Enero';
HY.applyFile(A, a1, s2);
const b1 = clone(s2); b1.cells.A9 = 'de B'; b1.hojas.push({ id: 'h3', n: 'Marzo', o: 2, rows: 50, cols: 12, cells: { A1: 'x' }, styles: {}, colW: {}, rowH: {} });
HY.applyFile(B, b1, s2);
sync(A, B);
const mA = HY.toFile(A); const mB = HY.toFile(B);
check('se fusionan igual en los dos', canon(mA) === canon(mB));
check('queda todo', mA.hn === 'Enero' && mA.cells.A9 === 'de B' && mA.hojas.length === 2 && mA.hojas[0].cells.D4 === 'de A' && mA.hojas[1].n === 'Marzo', canon(mA.hojas.map((h) => h.n)));

// A borra la hoja 2 (con prev); B, sin saberlo, escribe en ella → no reaparece
const a2 = clone(mA); a2.hojas = a2.hojas.filter((h) => h.id !== 'h2');
HY.applyFile(A, a2, mA);
const b2 = clone(mB); b2.hojas[0].cells.Z1 = 'tarde';
HY.applyFile(B, b2, mB);
sync(A, B);
const gA = HY.toFile(A);
check('borrada en A: no vuelve aunque B escribió en ella', gA.hojas.length === 1 && gA.hojas[0].id === 'h3' && canon(gA) === canon(HY.toFile(B)));
check('sameContent con una hoja de menos → distinto', !HY.sameContent(A, mA));
// Deshacer el borrado en A (v0.0.31): la hoja vuelve con el mismo id y su contenido, y llega a B
{
  const a3 = clone(gA); a3.hojas.unshift(clone(mA.hojas.find((h) => h.id === 'h2')));
  HY.applyFile(A, a3, gA);
  sync(A, B);
  const gB = HY.toFile(B); const h2 = gB.hojas.find((h) => h.id === 'h2');
  check('deshacer borrar (misma id): vuelve en los dos con su contenido', !!h2 && h2.cells.D4 === 'de A' && canon(HY.toFile(A)) === canon(gB), canon(gB.hojas.map((h) => h.id)));
  // y se vuelve a borrar (rehacer) para seguir como antes
  HY.applyFile(A, gA, HY.toFile(A)); sync(A, B);
  check('rehacer borrar: se va otra vez de los dos', HY.toFile(B).hojas.length === 1);
}

// Un main.js viejo (copia sin la hoja h3 que llegó de B) no la borra: prev = la misma copia vieja
const viejo = clone(a2); viejo.hojas = []; viejo.cells.A2 = 'cambio';
const prevViejo = clone(viejo); delete prevViejo.cells.A2;
HY.applyFile(A, viejo, prevViejo);
check('copia vieja sin la hoja que llegó: no la borra', HY.toFile(A).hojas.length === 1 && HY.toFile(A).cells.A2 === 'cambio');
// Sin prev (reparar), lo que el archivo no tiene se borra
const C = viaCloud(A);
HY.applyFile(C, viejo);
check('sin prev: el archivo manda (la hoja se borra)', HY.toFile(C).hojas.length === 0);

// Cambiar solo la vista de una hoja: nada para subir
const v1 = HY.toFile(A); const v2 = clone(v1); v2.hojas[0].view = 'tabla';
check('cambiar solo la vista de una hoja: 0 cambios', HY.applyFile(A, v2, v1) === 0);
// Inmovilizado, tipos, combinadas y ajustes del Reporte de una hoja
const v3 = clone(v2); Object.assign(v3.hojas[0], { frz: { r: 1, c: 0 }, tipos: { 1: { t: 'n' } }, merges: ['A1:B1'], vista: { niveles: 2 } });
HY.applyFile(A, v3, v2);
const D = viaCloud(A); const fD = HY.toFile(D).hojas[0];
check('frz, tipos, merges y vista de una hoja viajan', fD.frz.r === 1 && fD.tipos[1].t === 'n' && fD.merges[0] === 'A1:B1' && fD.vista.niveles === 2);
check('…y no tocan la primera', !HY.toFile(D).merges && !HY.toFile(D).frz);
// Orden y nombre de la primera viajan
const v4 = clone(v3); v4.ho = 5;
HY.applyFile(A, v4, v3);
check('orden de la primera (ho) viaja', HY.toFile(viaCloud(A)).ho === 5);
// Ida y vuelta toWork/toStored después de la nube
const back = toStored(toWork(strip(HY.toFile(A)), 'h3'));
check('ida y vuelta por memoria después de la nube', canon(strip(back)) === canon(strip(HY.toFile(A))));

console.log(mal ? `${mal} MAL` : 'todo OK');
if (mal) process.exit(1);

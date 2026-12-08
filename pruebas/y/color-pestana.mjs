// v0.2.2: color de la pestaña de cada hoja (tc) en hojas.js (guardado ↔ memoria, Deshacer con applyBook) y en Yjs
// (viaja entre dispositivos; sacarlo también llega). Correr con: bash pruebas/y/correr.sh pruebas/y/color-pestana.mjs
import * as HY from '../../src/hoja-y.js';
import { toWork, toStored, applyBook } from '../../src/hojas.js';

let mal = 0;
const check = (n, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${n}${extra ? ` → ${extra}` : ''}`); };
const clone = (x) => JSON.parse(JSON.stringify(x));
const sync = (a, b) => { HY.merge(a, HY.stateBytes(b)); HY.merge(b, HY.stateBytes(a)); };

const base = {
  id: 'p', name: 'Libro', created: 1, updated: 1, rows: 5, cols: 3, cells: { A1: 'uno' }, styles: {}, colW: {}, rowH: {},
  hojas: [{ id: 'h2', n: 'Ventas', o: 1, rows: 5, cols: 3, cells: { A1: 'dos' }, styles: {}, colW: {}, rowH: {} }],
};
// 1. hojas.js
const st = clone(base);
applyBook(st, [{ t: 'meta', id: '0', f: 'tc', b: '', a: '#C00000' }, { t: 'meta', id: 'h2', f: 'tc', b: '', a: '#00B050' }], false);
check('poner color a la primera y a otra', st.tc === '#C00000' && st.hojas[0].tc === '#00B050');
const w = toWork(st, 'h2');
check('en memoria: la que se ve lo tiene arriba, la primera en hojas', w.tc === '#00B050' && w.hojas.find((h) => h.id === '0').tc === '#C00000');
const back = toStored(w);
check('y vuelve igual', back.tc === '#C00000' && back.hojas[0].tc === '#00B050');
const r = applyBook(st, [{ t: 'meta', id: 'h2', f: 'tc', b: '', a: '#00B050' }], true);
check('deshacer saca el color', r.done === 1 && st.hojas[0].tc === undefined);
const r2 = applyBook(st, [{ t: 'meta', id: '0', f: 'tc', b: '#FF0000', a: '#FFFF00' }], true);
check('deshacer algo que cambió otro después: salteado', r2.skipped === 1 && st.tc === '#C00000');

// 2. Yjs: dos dispositivos
const A = HY.newDoc(); HY.applyFile(A, base);
const B = HY.fromBytes(HY.stateBytes(A));
const f1 = clone(base); f1.tc = '#7030A0'; f1.hojas[0].tc = '#FFC000';
check('cambia algo', HY.applyFile(A, f1, base) > 0);
sync(A, B);
const fb = HY.toFile(B);
check('B recibe los colores', fb.tc === '#7030A0' && fb.hojas[0].tc === '#FFC000', JSON.stringify([fb.tc, fb.hojas[0].tc]));
check('sameContent ve el color', HY.sameContent(B, f1) && !HY.sameContent(B, base));
const f2 = clone(f1); delete f2.tc; delete f2.hojas[0].tc;
HY.applyFile(B, f2, f1); sync(A, B);
const fa = HY.toFile(A);
check('sacarlo también llega (y el mezclado no lo devuelve)', fa.tc === undefined && fa.hojas[0].tc === undefined && ({ ...f1, ...fa }).tc === undefined);
const sin = clone(base); // un archivo de antes (sin tc) con prev: no borra el color de otro
HY.applyFile(A, f1, f2); sync(A, B);
HY.applyFile(B, { ...clone(f1), cells: { A1: 'cambio' } }, f1); sync(A, B);
check('escribir en otra parte no toca el color', HY.toFile(A).tc === '#7030A0' && HY.toFile(A).cells.A1 === 'cambio');
check('archivo sin colores (base) se reconoce distinto', !HY.sameContent(A, sin));
console.log(mal ? `${mal} MAL` : 'todo OK');

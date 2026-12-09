// v0.2.3: formato condicional (cf) de cada hoja en hojas.js (guardado ↔ memoria) y en Yjs (viaja; sacar todas = []
// también llega; un archivo viejo sin cf no lo borra). Correr con: bash pruebas/y/correr.sh pruebas/y/condicional-y.mjs
import * as HY from '../../src/hoja-y.js';
import { toWork, toStored } from '../../src/hojas.js';
import { takeBase, diff } from '../../src/historial.js';

let mal = 0;
const check = (n, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${n}${extra ? ` → ${extra}` : ''}`); };
const clone = (x) => JSON.parse(JSON.stringify(x));
const sync = (a, b) => { HY.merge(a, HY.stateBytes(b)); HY.merge(b, HY.stateBytes(a)); };
const R1 = { id: 'a', r: 'A1:A5', t: 'gt', v: '10', bg: '#FFC7CE' };
const R2 = { id: 'b', r: 'B:B', t: 'cs2' };
const base = {
  id: 'p', name: 'Libro', created: 1, updated: 1, rows: 5, cols: 3, cells: { A1: 'uno' }, styles: {}, colW: {}, rowH: {},
  hojas: [{ id: 'h2', n: 'Ventas', o: 1, rows: 5, cols: 3, cells: { A1: 'dos' }, styles: {}, colW: {}, rowH: {} }],
};
// hojas.js
const st = clone(base); st.cf = [R1]; st.hojas[0].cf = [R2];
const w = toWork(st, 'h2');
check('en memoria: la que se ve tiene su cf arriba', JSON.stringify(w.cf) === JSON.stringify([R2]) && JSON.stringify(w.hojas.find((h) => h.id === '0').cf) === JSON.stringify([R1]));
const back = toStored(w);
check('y vuelve igual', JSON.stringify(back.cf) === JSON.stringify([R1]) && JSON.stringify(back.hojas[0].cf) === JSON.stringify([R2]));
// Deshacer
const sh = { rows: 5, cols: 3, cells: {}, styles: {}, colW: {}, rowH: {} };
const b0 = takeBase(sh); sh.cf = [R1];
const ch = diff(b0, sh);
check('el Deshacer anota m:cf', ch.length === 1 && ch[0][0] === 'm' && ch[0][1] === 'cf');
// Yjs
const A = HY.newDoc(); HY.applyFile(A, base);
const B = HY.fromBytes(HY.stateBytes(A));
const fa = clone(base); fa.cf = [R1]; fa.hojas[0].cf = [R2];
HY.applyFile(A, fa, base);
sync(A, B);
const fb = HY.toFile(B);
check('las reglas llegan (primera hoja y otra)', JSON.stringify(fb.cf) === JSON.stringify([R1]) && JSON.stringify(fb.hojas[0].cf) === JSON.stringify([R2]));
// Un archivo viejo (sin cf) escrito con prev no lo borra
const old = clone(base); old.cells = { A1: 'tres' };
HY.applyFile(B, old, base);
sync(A, B);
check('una versión vieja (sin cf) no lo borra', JSON.stringify(HY.toFile(A).cf) === JSON.stringify([R1]));
// Sacar todas: [] llega
const fa2 = clone(fa); fa2.cf = [];
HY.applyFile(A, fa2, fa);
sync(A, B);
check('sacar todas ([]) llega', JSON.stringify(HY.toFile(B).cf) === '[]');
console.log(mal ? `\n${mal} MAL` : '\nTodo OK');

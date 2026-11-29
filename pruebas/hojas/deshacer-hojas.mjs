// Deshacer de las hojas (v0.0.31): applyBook / applyCells de src/hojas.js en Node, sin nada más.
// node pruebas/hojas/deshacer-hojas.mjs
import { toWork, toStored, hojasOf, applyBook, applyCells, readHoja, H0 } from '../../src/hojas.js';
import { makeHistory } from '../../src/historial.js';

let bad = 0;
const ok = (c, m) => { console.log(`${c ? 'OK ' : 'MAL'} ${m}`); if (!c) bad++; };
const J = (x) => JSON.stringify(x);
const base = () => ({
  id: 'f', name: 'P', rows: 50, cols: 12, cells: { A1: 'uno', B1: '=Ventas!A1' }, styles: {}, hojas: [
    { id: 'x', n: 'Ventas', o: 1, rows: 50, cols: 12, cells: { A1: '7' } },
    { id: 'y', n: 'Gastos', o: 2, rows: 50, cols: 12, cells: { A1: '=Ventas!A1*2' } },
  ],
});
const names = (st) => hojasOf(st).map((h) => h.n).join(',');

// Agregar
{
  const st = base();
  const ops = [{ t: 'add', id: 'z', d: { n: 'Nueva', o: 3, rows: 50, cols: 12, cells: {} } }];
  ok(applyBook(st, ops, false).done === 1 && names(st) === 'Hoja1,Ventas,Gastos,Nueva', 'agregar');
  st.hojas.find((h) => h.id === 'z').cells.A1 = 'escrito después';
  ok(applyBook(st, ops, true).done === 1 && names(st) === 'Hoja1,Ventas,Gastos', 'deshacer agregar (se va)');
  ok(ops[0].d.cells.A1 === 'escrito después', 'lo escrito después queda guardado para rehacer');
  ok(applyBook(st, ops, false).done === 1 && st.hojas.find((h) => h.id === 'z').cells.A1 === 'escrito después', 'rehacer agregar (vuelve con lo escrito)');
  st.hojas = st.hojas.filter((h) => h.id !== 'z'); // otro dispositivo la borró
  const r = applyBook(st, ops, true);
  ok(r.done === 0 && r.skipped === 1, 'deshacer agregar de una hoja que ya no está: salteado');
}
// Borrar una del medio, con #¡REF! en otra
{
  const st = base();
  const ops = [{ t: 'del', id: 'x' }, { t: 'cell', id: 'y', k: 'A1', b: '=Ventas!A1*2', a: '=#¡REF!*2' }, { t: 'cell', id: H0, k: 'B1', b: '=Ventas!A1', a: '=#¡REF!' }];
  applyBook(st, ops.slice(0, 1), false);
  applyBook(st, ops.slice(1), false);
  ok(names(st) === 'Hoja1,Gastos' && st.cells.B1 === '=#¡REF!', 'borrar');
  const r = applyBook(st, ops, true);
  ok(r.done === 3 && names(st) === 'Hoja1,Ventas,Gastos' && st.hojas.find((h) => h.id === 'x').cells.A1 === '7', 'deshacer borrar: vuelve con su contenido y su lugar');
  ok(st.cells.B1 === '=Ventas!A1' && st.hojas.find((h) => h.id === 'y').cells.A1 === '=Ventas!A1*2', 'deshacer borrar: las fórmulas vuelven');
  ok(applyBook(st, ops, false).done === 3 && names(st) === 'Hoja1,Gastos', 'rehacer borrar');
}
// Borrar la primera guardada ('0'): la siguiente pasa a su lugar
{
  const st = base(); st.hn = 'Inicio';
  const ops = [{ t: 'del0', nx: 'x' }];
  applyBook(st, ops, false);
  ok(names(st) === 'Ventas,Gastos' && st.cells.A1 === '7' && !st.hojas.some((h) => h.id === 'x'), 'borrar la primera: Ventas pasa arriba');
  st.cells.C3 = 'después';
  applyBook(st, ops, true);
  const x = st.hojas.find((h) => h.id === 'x');
  ok(names(st) === 'Inicio,Ventas,Gastos' && st.cells.A1 === 'uno' && x && x.cells.A1 === '7' && x.cells.C3 === 'después', 'deshacer: la primera vuelve y Ventas conserva lo escrito');
  ok(st.hn === 'Inicio' && !st.ho, 'deshacer: nombre y orden de la primera');
  applyBook(st, ops, false);
  ok(names(st) === 'Ventas,Gastos' && st.cells.C3 === 'después', 'rehacer');
}
// Renombrar (meta) y mover (órdenes)
{
  const st = base();
  const ops = [{ t: 'meta', id: 'x', f: 'n', b: 'Ventas', a: 'Ingresos' }];
  applyBook(st, ops, false);
  ok(names(st) === 'Hoja1,Ingresos,Gastos', 'renombrar');
  applyBook(st, ops, true);
  ok(names(st) === 'Hoja1,Ventas,Gastos', 'deshacer renombrar');
  applyBook(st, ops, false);
  st.hojas.find((h) => h.id === 'x').n = 'Otro'; // otro la renombró
  let r = applyBook(st, ops, true);
  ok(r.done === 0 && r.skipped === 1 && names(st) === 'Hoja1,Otro,Gastos', 'deshacer renombrar con otro nombre puesto después: salteado');
  // nombre tomado mientras tanto
  st.hojas.find((h) => h.id === 'x').n = 'Ingresos'; st.hojas.find((h) => h.id === 'y').n = 'Ventas';
  r = applyBook(st, ops, true);
  ok(r.done === 0 && names(st) === 'Hoja1,Ingresos,Ventas', 'no repite un nombre que tomó otra hoja');
  // Renombrar la primera
  const st2 = base();
  applyBook(st2, [{ t: 'meta', id: H0, f: 'n', b: 'Hoja1', a: 'Resumen' }], false);
  ok(st2.hn === 'Resumen', 'renombrar la primera (hn)');
  applyBook(st2, [{ t: 'meta', id: H0, f: 'n', b: 'Hoja1', a: 'Resumen' }], true);
  ok(st2.hn === undefined, 'deshacer: sin hn');
  // Mover: la primera a la derecha
  const mv = [{ t: 'meta', id: H0, f: 'o', b: 0, a: 1 }, { t: 'meta', id: 'x', f: 'o', b: 1, a: 0 }];
  applyBook(st2, mv, false);
  ok(names(st2) === 'Ventas,Hoja1,Gastos' && st2.ho === 1, 'mover');
  applyBook(st2, mv, true);
  ok(names(st2) === 'Hoja1,Ventas,Gastos' && st2.ho === undefined, 'deshacer mover');
}
// Duplicar = agregar + órdenes
{
  const st = base();
  const ops = [{ t: 'add', id: 'c', d: { n: 'Ventas (2)', o: 0, cells: { A1: '7' } } }, { t: 'meta', id: 'c', f: 'o', b: 0, a: 2 }, { t: 'meta', id: 'y', f: 'o', b: 2, a: 3 }];
  applyBook(st, ops, false);
  ok(names(st) === 'Hoja1,Ventas,Ventas (2),Gastos', 'duplicar');
  const r = applyBook(st, ops, true);
  ok(r.done === 3 && names(st) === 'Hoja1,Ventas,Gastos', 'deshacer duplicar');
  applyBook(st, ops, false);
  ok(names(st) === 'Hoja1,Ventas,Ventas (2),Gastos', 'rehacer duplicar');
}
// Con la memoria (toWork / toStored), viendo otra hoja
{
  const w = toWork(base(), 'y');
  const st = toStored(w);
  applyBook(st, [{ t: 'del', id: 'y' }], false);
  const w2 = toWork(st, 'y');
  ok(w2.ha === H0 && hojasOf(w2).length === 2, 'borrar la que se ve: se pasa a la primera');
  ok(J(readHoja(toStored(toWork(base(), 'x')), 'x').cells) === J({ A1: '7' }), 'readHoja con la hoja a la vista');
}
// applyCells (fórmulas de otras hojas que corrió un insertar)
{
  const cells = { y: { A1: '=Ventas!A6' } };
  const ops = [{ t: 'cell', id: 'y', k: 'A1', b: '=Ventas!A5', a: '=Ventas!A6' }];
  let r = applyCells((id) => cells[id] || null, ops, true);
  ok(r.done === 1 && cells.y.A1 === '=Ventas!A5', 'applyCells deshacer');
  r = applyCells((id) => cells[id] || null, ops, false);
  ok(r.done === 1 && cells.y.A1 === '=Ventas!A6', 'applyCells rehacer');
  cells.y.A1 = 'otro';
  r = applyCells((id) => cells[id] || null, ops, true);
  ok(r.done === 0 && r.skipped === 1, 'applyCells: cambiado después = salteado');
  r = applyCells(() => null, ops, true);
  ok(r.skipped === 1, 'applyCells: hoja que no está = salteado');
  const vac = { y: {} };
  applyCells((id) => vac[id], [{ t: 'cell', id: 'y', k: 'B2', b: null, a: '=X!A1' }], false);
  ok(vac.y.B2 === '=X!A1', 'applyCells: de vacía a fórmula');
  applyCells((id) => vac[id], [{ t: 'cell', id: 'y', k: 'B2', b: null, a: '=X!A1' }], true);
  ok(!('B2' in vac.y), 'applyCells: vuelve a vacía (sin clave)');
}
// historial: swap
{
  const h = makeHistory();
  h.push('f', [['c', 'A1', null, '1']], 'a');
  h.push('f#x', [['c', 'A1', null, '2']], 'b');
  h.swap('f', 'f#x');
  ok(h.of('f').undo[0].label === 'b' && h.of('f#x').undo[0].label === 'a', 'swap de historiales');
  h.swap('f', 'f#nada');
  ok(h.of('f').undo.length === 0 && h.of('f#nada').undo[0].label === 'b', 'swap con uno vacío');
}
console.log(bad ? `\n${bad} MAL` : '\nTodo OK');
process.exit(bad ? 1 : 0);

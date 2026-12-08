// Prueba de src/texto-rico.js (v0.2.1: formato en una parte del texto de una celda). Uso: node pruebas/formulas/texto-rico.mjs
import { setRun, clearRuns, shiftRuns, allHave, richHtml, runsToChars, charsToRuns } from '../../src/texto-rico.js';
let mal = 0;
const check = (name, got, want) => { const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${name}${ok ? '' : ` → ${JSON.stringify(got)} (esperado ${JSON.stringify(want)})`}`); };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const T = 'Hola mundo lindo';
let rt = setRun(null, T, 5, 10, 'b', 1);
check('negrita en «mundo»', rt, [[5, 10, { b: 1 }]]);
rt = setRun(rt, T, 0, 4, 'fc', '#C62828');
check('rojo en «Hola»', rt, [[0, 4, { fc: '#C62828' }], [5, 10, { b: 1 }]]);
check('«mundo» toda en negrita', allHave(rt, T, 5, 10, 'b'), true);
check('«mundo lindo» no toda', allHave(rt, T, 5, 16, 'b'), false);
rt = setRun(rt, T, 7, 16, 'b', 1);
check('negrita se junta (mundo lindo)', rt, [[0, 4, { fc: '#C62828' }], [5, 16, { b: 1 }]]);
rt = setRun(rt, T, 5, 16, 'b', 0);
check('sacar la negrita', rt, [[0, 4, { fc: '#C62828' }]]);
// Celda en negrita: una palabra sin negrita = b: 0
const base = { b: 1 };
let r2 = setRun(null, T, 0, 4, 'b', 0, base);
check('palabra sin negrita en celda en negrita', r2, [[0, 4, { b: 0 }]]);
check('...y volver a ponerla la limpia', setRun(r2, T, 0, 4, 'b', 1, base), null);
check('color igual al de la celda = sin color propio', setRun(null, T, 0, 4, 'fc', '#000000', { fc: '#000000' }), null);
// Escribir en la celda: los tramos siguen a sus letras
rt = [[5, 10, { b: 1 }]];
check('agregar adelante corre el tramo', shiftRuns(rt, T, `¡${T}`), [[6, 11, { b: 1 }]]);
check('agregar adentro lo agranda', shiftRuns(rt, T, 'Hola muundo lindo'), [[5, 11, { b: 1 }]]);
check('agregar justo después toma el formato de la letra de antes', shiftRuns(rt, T, 'Hola mundos lindo'), [[5, 11, { b: 1 }]]);
check('borrar parte lo achica', shiftRuns(rt, T, 'Hola mdo lindo'), [[5, 8, { b: 1 }]]);
check('borrar todo el tramo lo saca', shiftRuns(rt, T, 'Hola  lindo'), null);
check('texto nuevo distinto: sin tramos raros', shiftRuns(rt, T, 'otra cosa'), null);
check('borrar formato', clearRuns([[0, 16, { b: 1, fc: '#1565C0' }]], T, 0, 5), [[5, 16, { b: 1, fc: '#1565C0' }]]);
// HTML
check('html', richHtml('a<b c', [[2, 3, { b: 1 }], [4, 5, { s: 1 }]], esc, { u: 1 }), 'a&lt;<span class="rt" style="font-weight:700;">b</span> <span class="rt" style="text-decoration:underline line-through;">c</span>');
check('tramos fuera del texto se recortan', charsToRuns(runsToChars([[3, 99, { i: 1 }]], 5)), [[3, 5, { i: 1 }]]);
console.log(mal ? `\n${mal} MAL` : '\nTODO OK');

// Paso 9 / 3c-3b-2 (v0.0.28): fórmulas que usan otra hoja (=Hoja2!A1, rangos, 'Con espacios'!A1), circulares entre
// hojas, hoja que no está, traducir al inglés con las hojas del libro, insertar/borrar y mover que corren las
// referencias desde otras hojas, renombrar y borrar una hoja. Uso: node pruebas/formulas/otra-hoja.mjs
import {
  makeBook, translateFormula, shiftRefs, moveRefs, offsetRefs, scopeFor, renameSheetRefs, dropSheetRefs, quoteSheet, usesSheets, valueText,
} from '../../src/formulas.js';
import { hojasData, dupName, ordersOf, toWork } from '../../src/hojas.js';
let bien = 0; let mal = 0;
const eq = (got, want, what) => { const g = JSON.stringify(got); const w = JSON.stringify(want); if (g === w) bien++; else { mal++; console.log(`MAL ${what}: ${g} (esperaba ${w})`); } };

const list = [
  { id: '0', n: 'Hoja1', cells: { A1: '=Hoja2!A1*2', A2: '=SUMA(Hoja2!A1:A3)', A3: "='Mis datos'!B2&\"!\"", A4: '=hoja2!A2', A5: '=Nada!A1', A6: '=SUMA(Hoja2!A:A)', A7: '=Hoja2!B1', B1: '5', A8: '=BUSCARV("y";Hoja2!C1:D3;2;FALSO)', A9: '=CONTAR.SI(Hoja2!A1:A3;">1")', A10: '=Hoja2!A1' } },
  { id: 'b', n: 'Hoja2', cells: { A1: '3', A2: '4', A3: '=Hoja1!B1', B1: '=Hoja1!A7', C1: 'x', D1: '1', C2: 'y', D2: '2' } },
  { id: 'c', n: 'Mis datos', cells: { B2: 'hola' } },
];
const bk = makeBook(list);
const c1 = bk.calc('0');
const v = (k) => valueText(c1.get(k));
eq(v('A1'), '6', 'Hoja2!A1*2');
eq(v('A2'), '12', 'SUMA(Hoja2!A1:A3) con una fórmula que vuelve a la Hoja1');
eq(v('A3'), 'hola!', "'Mis datos'!B2");
eq(v('A4'), '4', 'nombre en minúsculas');
eq(v('A5'), '#¡REF!', 'hoja que no está');
eq(c1.get('A5').msg, 'No hay una hoja «Nada»', 'mensaje de la hoja que no está');
eq(v('A6'), '12', 'columna entera de otra hoja');
eq(v('A7'), '#¡CIRCULAR!', 'circular entre dos hojas');
eq(v('A8'), '2', 'BUSCARV en otra hoja');
eq(v('A9'), '3', 'CONTAR.SI en otra hoja');
eq(valueText(bk.calc('b').get('A3')), '5', 'la Hoja2 usa la Hoja1');
// Sin libro (una sola hoja): #¡REF!
eq(valueText(makeBook([{ id: '0', n: 'Hoja1', cells: { A1: '=Hoja2!A1' } }]).calc('0').get('A1')), '#¡REF!', 'sin la hoja');
// Una hoja se nombra a sí misma
eq(valueText(makeBook([{ id: '0', n: 'Hoja1', cells: { A1: '7', A2: '=Hoja1!A1+1' } }]).calc('0').get('A2')), '8', 'la misma hoja por su nombre');

// Mal escrito
const bad = makeBook([{ id: '0', n: 'H', cells: { A1: '=Hoja2!', A2: "='Sin cerrar!A1", A3: "='Mi hoja'A1" } }]).calc('0');
eq(bad.get('A1').code, '#¡ERROR!', 'Hoja2! sin celda');
eq(bad.get('A2').code, '#¡ERROR!', 'comilla sin cerrar');
eq(bad.get('A3').code, '#¡ERROR!', 'falta «!»');

// Nombres entre comillas
eq(quoteSheet('Hoja2'), 'Hoja2!', 'simple');
eq(quoteSheet('Mis datos'), "'Mis datos'!", 'con espacio');
eq(quoteSheet("Juan's"), "'Juan''s'!", 'con comilla');
eq(quoteSheet('Q1'), "'Q1'!", 'parece una celda');
eq(quoteSheet('Año'), 'Año!', 'con ñ (app)');
eq(quoteSheet('Año', 'en'), "'Año'!", 'con ñ (Excel)');
eq(quoteSheet('2024'), "'2024'!", 'empieza con número');
eq(makeBook([{ id: '0', n: 'H', cells: { A1: "='Juan''s'!A1" } }, { id: '1', n: "Juan's", cells: { A1: '9' } }]).calc('0').get('A1'), 9, "comilla dentro: 'Juan''s'!A1");

// Traducir al .xlsx y desde el .xlsx
const S = new Set(['hoja1', 'hoja2', 'mis datos']);
eq(translateFormula('=SUMA(Hoja2!A1:A3;1,5)', 'en', S), 'SUM(Hoja2!A1:A3,1.5)', 'al inglés');
eq(translateFormula("='Mis datos'!B2", 'en', S), "'Mis datos'!B2", 'al inglés con espacio');
eq(translateFormula('=Nada!A1', 'en', S), null, 'hoja que no viaja');
eq(translateFormula('=Hoja2!A1', 'en'), null, 'sin hojas: como antes');
eq(translateFormula('=Hoja2!A1', 'en', new Map([['hoja2', 'Datos 2']])), "'Datos 2'!A1", 'con otro nombre en Excel');
eq(translateFormula("SUM('My data'!B2:B3,Sheet2!A1)", 'es', new Map([['my data', 'Mis datos'], ['sheet2', 'Hoja2']])), "=SUMA('Mis datos'!B2:B3;Hoja2!A1)", 'desde el inglés');
eq(translateFormula('SUM([1]Sheet1!A1)', 'es', new Map([['sheet1', 'Hoja1']])), null, 'libro externo: queda el valor');
eq(usesSheets("='Mis datos'!A1"), true, 'usa otra hoja');
eq(usesSheets('="a!b"'), false, '«!» dentro de un texto');

// Insertar una fila arriba de la 1 en la Hoja2: en la Hoja2, sus referencias (sin hoja o «Hoja2!»); en la Hoja1, solo «Hoja2!»
eq(shiftRefs('=A1+Hoja2!A1+Hoja1!A1', 'r', 0, 1, scopeFor('Hoja2')), '=A2+Hoja2!A2+Hoja1!A1', 'en la misma hoja');
eq(shiftRefs('=A1+Hoja2!A1+SUMA(Hoja2!A1:A3)+hoja2!B:B', 'r', 0, 1, scopeFor('Hoja2', true)), '=A1+Hoja2!A2+SUMA(Hoja2!A2:A4)+hoja2!B:B', 'desde otra hoja');
eq(shiftRefs('=A1+Hoja2!A1', 'r', 0, 1), '=A2+Hoja2!A1', 'sin scope: solo sin hoja (como antes)');
eq(shiftRefs('=Hoja2!A1+1', 'r', 0, -1, scopeFor('Hoja2', true)), '=#¡REF!+1', 'borrar la fila: #¡REF! sin «Hoja2!»');
eq(shiftRefs("='Mis datos'!C3", 'c', 1, 1, scopeFor('mis datos', true)), "='Mis datos'!D3", 'columna, con comillas');
// Mover (cortar y pegar) en la Hoja2
eq(moveRefs('=Hoja2!A1+A1', { r1: 0, c1: 0, r2: 0, c2: 0 }, 2, 1, scopeFor('Hoja2', true)), '=Hoja2!B3+A1', 'mover desde otra hoja');
// Copiar: también corre las de otra hoja (como Excel), respeta $
eq(offsetRefs('=Hoja2!A1+Hoja2!$A$1', 1, 0), '=Hoja2!A2+Hoja2!$A$1', 'copiar');
// Renombrar y borrar
eq(renameSheetRefs('=Hoja2!A1+hoja2!B1+Hoja3!A1', 'Hoja2', 'Mis ventas'), "='Mis ventas'!A1+'Mis ventas'!B1+Hoja3!A1", 'renombrar');
eq(renameSheetRefs('=A1', 'Hoja2', 'X'), '=A1', 'renombrar sin nada');
eq(dropSheetRefs('=Hoja2!A1+SUMA(Hoja2!A1:B2)+A1', 'Hoja2'), '=#¡REF!+SUMA(#¡REF!)+A1', 'borrar la hoja');

// hojas.js
const stored = { id: 'f', cells: { A1: 'uno' }, hn: 'Primera', hojas: [{ id: 'x', n: 'Otra', o: 1, cells: { A1: 'dos' } }] };
eq(hojasData(stored).map((h) => [h.id, h.n, h.data.cells.A1]), [['0', 'Primera', 'uno'], ['x', 'Otra', 'dos']], 'hojasData guardado');
eq(hojasData(toWork(stored, 'x')).map((h) => [h.id, h.n, h.data.cells.A1]), [['0', 'Primera', 'uno'], ['x', 'Otra', 'dos']], 'hojasData en memoria');
eq(dupName([{ n: 'Ventas' }, { n: 'Ventas (2)' }], 'Ventas'), 'Ventas (3)', 'dupName');
eq(dupName([{ n: 'A'.repeat(31) }], 'A'.repeat(31)), `${'A'.repeat(27)} (2)`, 'dupName largo');
eq(ordersOf(['b', '0', 'c']), { b: 0, 0: 1, c: 2 }, 'ordersOf');
console.log(`${bien} bien, ${mal} mal`);
if (mal) process.exit(1);

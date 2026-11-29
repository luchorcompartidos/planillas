// Paso 9 / 3c-3b-2 (v0.0.28): .xlsx con varias hojas. Exportar: una hoja de Excel por pestaña, en orden, con las
// fórmulas que usan otra hoja (en inglés, con su resultado) y la hoja que se ve como activa. Importar: «book» (todas en
// un archivo, con sus nombres y fórmulas), «first» (solo la primera; lo de otras hojas queda como valor, con aviso),
// cancelar, y sin elegir (una planilla por hoja, como antes). Una sola hoja «Hoja1»: la de Excel con el nombre de la planilla.
// Uso: bash pruebas/xlsx/correr.sh pruebas/xlsx/hojas.mjs   (deja /tmp/xlsx-salida/hojas.xlsx)
import { writeFileSync } from 'node:fs';
import { toXlsx, toCsv, importAny } from './transfer.js';
import { toWork } from './hojas.js';
import ExcelJS from 'exceljs';
const OUT = process.env.OUT || '/tmp/xlsx-salida';
let bad = 0;
const ok = (cond, what) => { if (!cond) { bad++; console.log('MAL:', what); } else console.log('OK ', what); };
const base = { id: 'x', name: 'Libro', created: 0, updated: 0, rows: 50, cols: 12, colW: {}, rowH: {} };

// Guardado: lo de arriba es la primera hoja («Resumen»); orden: Resumen, Mis datos, Precios
const stored = {
  ...base, hn: 'Resumen',
  cells: { A1: 'Total', B1: "=SUMA('Mis datos'!B2:B3)", B2: '=Precios!A1*2', B3: '=Nada!A1', B4: "='Mis datos'!A2" },
  styles: { B1: { b: 1 } },
  hojas: [
    { id: 'p', n: 'Precios', o: 2, rows: 50, cols: 12, cells: { A1: '10' }, styles: {}, colW: { 0: 20 }, rowH: {}, frz: { r: 1, c: 0 } },
    { id: 'm', n: 'Mis datos', o: 1, rows: 50, cols: 12, cells: { A1: 'Nombre', B1: 'Monto', A2: 'café', B2: '3,5', B3: '=Precios!A1' }, styles: {}, colW: {}, rowH: {}, merges: ['A5:B5'] },
  ],
};
const buf = Buffer.from(await (await toXlsx(toWork(stored, 'm'))).arrayBuffer());
writeFileSync(`${OUT}/hojas.xlsx`, buf);
const wb = new ExcelJS.Workbook(); await wb.xlsx.load(buf);
ok(wb.worksheets.map((w) => w.name).join('|') === 'Resumen|Mis datos|Precios', `hojas en orden: ${wb.worksheets.map((w) => w.name)}`);
const R = wb.getWorksheet('Resumen'); const M = wb.getWorksheet('Mis datos'); const P = wb.getWorksheet('Precios');
ok(R.getCell('B1').value.formula === "SUM('Mis datos'!B2:B3)" && R.getCell('B1').value.result === 13.5, `B1 ${JSON.stringify(R.getCell('B1').value)}`);
ok(R.getCell('B2').value.formula === 'Precios!A1*2' && R.getCell('B2').value.result === 20, `B2 ${JSON.stringify(R.getCell('B2').value)}`);
ok(R.getCell('B3').value === '=Nada!A1', `hoja que no está: va como texto ${JSON.stringify(R.getCell('B3').value)}`);
ok(R.getCell('B4').value.result === 'café', 'texto de otra hoja');
ok(M.getCell('B3').value.formula === 'Precios!A1' && P.getColumn(1).width === 20, 'Mis datos B3 y ancho de Precios');
ok((P.views || []).some((v) => v.state === 'frozen' && v.ySplit === 1), 'inmovilizado de Precios');
ok(wb.views && wb.views[0] && wb.views[0].activeTab === 1, `hoja activa: ${JSON.stringify(wb.views)}`);
// CSV: la hoja que se ve, con lo de otras hojas calculado
const csv = (await (toCsv(toWork(stored, 'm'))).text());
ok(/café;3,5/.test(csv) && /;10\r\n/.test(csv), `CSV de la que se ve: ${JSON.stringify(csv)}`);
const csv0 = await (toCsv(stored)).text();
ok(/Total;13,5/.test(csv0) && /;20/.test(csv0), `CSV de un guardado (la primera): ${JSON.stringify(csv0)}`);

// Una sola hoja de siempre: la de Excel con el nombre de la planilla; =Hoja1!A1 pasa a ese nombre
const one = { ...base, name: 'Gastos', cells: { A1: '2', A2: '=Hoja1!A1+1' } };
const wb1 = new ExcelJS.Workbook(); await wb1.xlsx.load(Buffer.from(await (await toXlsx(one)).arrayBuffer()));
ok(wb1.worksheets.length === 1 && wb1.worksheets[0].name === 'Gastos' && wb1.worksheets[0].getCell('A2').value.formula === 'Gastos!A1+1', `una hoja: ${wb1.worksheets[0].name} ${JSON.stringify(wb1.worksheets[0].getCell('A2').value)}`);
const back1 = await importAny('Gastos.xlsx', Buffer.from(await (await toXlsx(one)).arrayBuffer()));
ok(back1.files.length === 1 && back1.files[0].cells.A2 === '=Hoja1!A1+1' && !back1.files[0].hn, `vuelve como Hoja1: ${JSON.stringify(back1.files[0].cells)}`);

// Importar
let asked = null;
const book = await importAny('Libro.xlsx', buf, { choose: async (n, names) => { asked = [n, names]; return 'book'; } });
ok(asked && asked[0] === 3 && asked[1].join('|') === 'Resumen|Mis datos|Precios', `pregunta: ${JSON.stringify(asked)}`);
const f = book.files[0];
ok(book.files.length === 1 && f.name === 'Libro' && f.hn === 'Resumen', `un archivo: ${f.name} ${f.hn}`);
ok(f.cells.B1 === "=SUMA('Mis datos'!B2:B3)" && f.cells.B2 === '=Precios!A1*2', `fórmulas: ${JSON.stringify(f.cells)}`);
ok(f.hojas.length === 2 && f.hojas[0].n === 'Mis datos' && f.hojas[1].n === 'Precios' && !f.hojas[0].name, `hojas: ${JSON.stringify(f.hojas.map((h) => h.n))}`);
ok(f.hojas[0].cells.B3 === '=Precios!A1' && f.hojas[1].frz && f.hojas[1].frz.r === 1 && f.hojas[0].merges && f.hojas[0].merges[0] === 'A5:B5', 'lo de cada hoja');
ok(!book.lost.some((t) => /hojas|fórmula/.test(t)), `sin avisos de hojas ni fórmulas: ${JSON.stringify(book.lost)}`);
const first = await importAny('Libro.xlsx', buf, { choose: async () => 'first' });
const g = first.files[0];
ok(first.files.length === 1 && !g.hojas && !g.hn && g.name === 'Libro', 'solo la primera');
ok(g.cells.B1 === '13.5' && g.cells.B2 === '20' && g.cells.B4 === 'café', `lo de otras hojas: valores ${JSON.stringify(g.cells)}`);
ok(first.lost.some((t) => /3 hojas: se importó solo la primera \(«Resumen»\)/.test(t)) && first.lost.some((t) => /fórmulas usan/.test(t)), `avisos: ${JSON.stringify(first.lost)}`);
const none = await importAny('Libro.xlsx', buf, { choose: async () => null });
ok(none.canceled && !none.files.length, 'cancelar');
const each = await importAny('Libro.xlsx', buf);
ok(each.files.length === 3 && each.files[1].name === 'Libro - Mis datos', 'sin elegir: una por hoja (como antes)');

// Un libro armado con ExcelJS (como uno de afuera)
const wb2 = new ExcelJS.Workbook(); wb2.addWorksheet('Uno').getCell('A1').value = 1; const w2 = wb2.addWorksheet('Dos'); w2.getCell('A1').value = { formula: 'Uno!A1+1', result: 2 };
const b2 = await importAny('x.xlsx', Buffer.from(await wb2.xlsx.writeBuffer()), { choose: async () => 'book' });
ok(b2.files[0].hn === 'Uno' && b2.files[0].hojas[0].n === 'Dos' && b2.files[0].hojas[0].cells.A1 === '=Uno!A1+1', `hecho con ExcelJS: ${JSON.stringify(b2.files[0].hojas[0].cells)}`);
console.log(bad ? `${bad} MAL` : 'Todo OK');

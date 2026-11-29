// Etapa 4a (v0.0.18): las fórmulas van al .xlsx en inglés (con su resultado) y vuelven en castellano; las que la app no
// tiene quedan con su valor y aviso; el formato de número (nf) va y viene; el CSV lleva los resultados.
// Uso: bash pruebas/xlsx/correr.sh pruebas/xlsx/formulas.mjs   (deja /tmp/xlsx-salida/formulas*.xlsx para LibreOffice)
import { writeFileSync } from 'node:fs';
import { toXlsx, toCsv, importAny } from './transfer.js';
import ExcelJS from 'exceljs';
const OUT = process.env.OUT || '/tmp/xlsx-salida';
let bad = 0;
const ok = (cond, what) => { if (!cond) { bad++; console.log('MAL:', what); } else console.log('ok:', what); };
const base = { id: 'x', name: 'Fórmulas', created: 0, updated: 0, rows: 50, cols: 12, colW: {}, rowH: {} };

const f1 = {
  ...base,
  cells: {
    A1: 'Producto', B1: 'Precio', C1: 'Cant.', D1: 'Total', E1: 'Código',
    A2: 'café', B2: '3,5', C2: '2', D2: '=B2*C2', E2: '=MAYUSC(IZQUIERDA(A2;3))&"-"&LARGO(A2)',
    A3: 'té verde', B3: '1234.5', C3: '1', D3: '=B3*C3', E3: '=NOMPROPIO(A3)',
    D4: '=SUMA(D2:D3)', E4: '=SI(D4>1000;"mucho";"poco")', F4: '=TEXTO(D4;"#.##0,00")', G4: '=1/0', H4: '=SUMA(1;2', I4: '=A9+1,5',
  },
  styles: { D4: { nf: '#,##0.00', b: 1 }, B2: { nf: '"$ "#,##0.00' } },
};
const x1 = Buffer.from(await (await toXlsx(f1)).arrayBuffer());
writeFileSync(`${OUT}/formulas.xlsx`, x1);
// Lo que quedó en el .xlsx (ExcelJS directo)
const wb = new ExcelJS.Workbook(); await wb.xlsx.load(x1);
const ws = wb.worksheets[0];
const v = (a) => ws.getCell(a).value;
ok(v('D2').formula === 'B2*C2' && v('D2').result === 7, `D2 → ${JSON.stringify(v('D2'))}`);
ok(v('E2').formula === 'UPPER(LEFT(A2,3))&"-"&LEN(A2)' && v('E2').result === 'CAF-4', `E2 → ${JSON.stringify(v('E2'))}`);
ok(v('D4').formula === 'SUM(D2:D3)' && v('D4').result === 1241.5 && ws.getCell('D4').numFmt === '#,##0.00', `D4 → ${JSON.stringify(v('D4'))} ${ws.getCell('D4').numFmt}`);
ok(v('E4').formula === 'IF(D4>1000,"mucho","poco")' && v('E4').result === 'mucho', `E4 → ${JSON.stringify(v('E4'))}`);
ok(v('F4').formula === 'TEXT(D4,"#.##0,00")' && v('F4').result === '1.241,50', `F4 → ${JSON.stringify(v('F4'))}`);
ok(v('G4').formula === '1/0' && v('G4').result && v('G4').result.error === '#DIV/0!', `G4 → ${JSON.stringify(v('G4'))}`);
ok(v('H4') === '=SUMA(1;2', `H4 mal escrita va como texto → ${JSON.stringify(v('H4'))}`);
ok(v('I4').formula === 'A9+1.5' && v('I4').result === 1.5, `I4 → ${JSON.stringify(v('I4'))}`);
// Vuelta: en castellano
const back = await importAny('formulas.xlsx', x1);
const b1 = back.files[0];
for (const k of ['D2', 'E2', 'D3', 'E3', 'D4', 'E4', 'F4', 'G4', 'H4', 'I4']) ok(b1.cells[k] === f1.cells[k], `${k} vuelve: ${b1.cells[k]}`);
ok(b1.styles.D4 && b1.styles.D4.nf === '#,##0.00', `nf de D4 vuelve (${JSON.stringify(b1.styles.D4)})`);
ok(!back.lost.some((t) => /fórmula/.test(t)), `sin aviso de fórmulas (${JSON.stringify(back.lost)})`);
// CSV: los resultados
const csv = (await (await toCsv(f1, ';')).text()).replace(/^﻿/, '').split('\r\n');
ok(csv[1].startsWith('café;3,5;2;7;CAF-4;'), `CSV fila 2: ${csv[1]}`);
ok(csv[3].startsWith(';;;1241,5;mucho;1.241,50;#¡DIV/0!;'), `CSV fila 4: ${csv[3]}`);

// 1b) Paso 10 / 4b-1 (v0.0.22): condicionales, búsqueda, fechas, CONCAT y UNIRCADENAS. Las nuevas de Excel con «_xlfn.»;
// =HOY() sin formato va con formato de fecha; en el CSV, como fecha. Deja /tmp/xlsx-salida/funciones-4b.xlsx (LibreOffice).
const f4 = {
  ...base, name: 'Funciones 4b',
  cells: {
    A1: 'Cat', B1: 'Prod', C1: 'Imp', D1: 'Fecha',
    A2: 'Bebidas', B2: 'Agua', C2: '100', D2: '05/01/2026',
    A3: 'Almacén', B3: 'Arroz', C3: '1500', D3: '20/01/2026',
    A4: 'Bebidas', B4: 'Jugo', C4: '800', D4: '03/02/2026',
    F1: '=SUMAR.SI(A2:A4;"Bebidas";C2:C4)', F2: '=CONTAR.SI(C2:C4;">500")', F3: '=PROMEDIO.SI(A2:A4;"Bebidas";C2:C4)',
    F4: '=SUMAR.SI.CONJUNTO(C2:C4;A2:A4;"Bebidas";C2:C4;">500")', F5: '=CONTAR.SI.CONJUNTO(A2:A4;"B*";C2:C4;"<1000")',
    G1: '=BUSCARV("Jugo";B2:C4;2;FALSO)', G2: '=BUSCARX("Arroz";B2:B4;A2:A4)', G3: '=INDICE(C2:C4;COINCIDIR("Agua";B2:B4;0))',
    H1: '=FECHA(2026;12;25)', H2: '=HOY()', H3: '=DIA(H1)&"/"&MES(H1)&"/"&AÑO(H1)', H4: '=H1+7',
    I1: '=CONCAT(B2;"-";B3)', I2: '=UNIRCADENAS(", ";VERDADERO;B2:B4)',
  },
  styles: {},
};
const x4 = Buffer.from(await (await toXlsx(f4)).arrayBuffer());
writeFileSync(`${OUT}/funciones-4b.xlsx`, x4);
const wb4 = new ExcelJS.Workbook(); await wb4.xlsx.load(x4);
const ws4 = wb4.worksheets[0]; const v4 = (a) => ws4.getCell(a).value;
const want4 = {
  F1: ['SUMIF(A2:A4,"Bebidas",C2:C4)', 900], F2: ['COUNTIF(C2:C4,">500")', 2], F3: ['AVERAGEIF(A2:A4,"Bebidas",C2:C4)', 450],
  F4: ['SUMIFS(C2:C4,A2:A4,"Bebidas",C2:C4,">500")', 800], F5: ['COUNTIFS(A2:A4,"B*",C2:C4,"<1000")', 2],
  G1: ['VLOOKUP("Jugo",B2:C4,2,FALSE)', 800], G2: ['_xlfn.XLOOKUP("Arroz",B2:B4,A2:A4)', 'Almacén'], G3: ['INDEX(C2:C4,MATCH("Agua",B2:B4,0))', 100],
  H1: ['DATE(2026,12,25)', 46381], H3: ['DAY(H1)&"/"&MONTH(H1)&"/"&YEAR(H1)', '25/12/2026'], H4: ['H1+7', 46388],
  I1: ['_xlfn.CONCAT(B2,"-",B3)', 'Agua-Arroz'], I2: ['_xlfn.TEXTJOIN(", ",TRUE,B2:B4)', 'Agua, Arroz, Jugo'],
};
const dnum = (x) => (x instanceof Date ? (x.getTime() - Date.UTC(1899, 11, 30)) / 86400000 : x); // ExcelJS lee como Date lo que tiene formato de fecha
for (const [k, [fx, res]] of Object.entries(want4)) ok(v4(k).formula === fx && dnum(v4(k).result) === res, `${k} → ${JSON.stringify(v4(k))}`);
ok(v4('H2').formula === 'TODAY()' && v4('H2').result instanceof Date, `H2 → ${JSON.stringify(v4('H2'))}`);
ok(ws4.getCell('H1').numFmt === 'dd/mm/yyyy' && ws4.getCell('H2').numFmt === 'dd/mm/yyyy' && ws4.getCell('H4').numFmt === 'dd/mm/yyyy' && !ws4.getCell('H3').numFmt, `formato de fecha automático (${ws4.getCell('H1').numFmt} ${ws4.getCell('H2').numFmt} ${ws4.getCell('H4').numFmt} ${ws4.getCell('H3').numFmt})`);
const back4 = (await importAny('funciones-4b.xlsx', x4)).files[0];
for (const k of Object.keys(f4.cells)) if (f4.cells[k].startsWith('=')) ok(back4.cells[k] === f4.cells[k], `${k} vuelve: ${back4.cells[k]}`);
const csv4 = (await (await toCsv(f4, ';')).text()).replace(/^﻿/, '').split('\r\n');
ok(csv4[0].endsWith(';900;800;25/12/2026;Agua-Arroz'), `CSV fila 1: ${csv4[0]}`);
ok(csv4[3].endsWith(';800;;01/01/2027;'), `CSV fila 4 (H4 = fecha): ${csv4[3]}`);

// 2) Libro de Excel con fórmulas compartidas (arrastradas), otra hoja y una función que no está
const wb2 = new ExcelJS.Workbook();
const s1 = wb2.addWorksheet('Datos'); const s2 = wb2.addWorksheet('Otra');
s1.getCell('A1').value = 1; s1.getCell('A2').value = 2; s1.getCell('A3').value = 3;
s1.getCell('B1').value = { formula: 'A1*10', result: 10, shareType: 'shared', ref: 'B1:B3' };
s1.getCell('B2').value = { sharedFormula: 'B1', result: 20 };
s1.getCell('B3').value = { sharedFormula: 'B1', result: 30 };
s1.getCell('C1').value = { formula: 'HLOOKUP(1,A1:B3,2,FALSE)', result: 10 };
s1.getCell('D1').value = { formula: 'VLOOKUP(2,A1:B3,2,FALSE)', result: 20 };
s1.getCell('D2').value = { formula: '_xlfn.XLOOKUP(3,A1:A3,B1:B3)', result: 30 };
s1.getCell('D3').value = { formula: '_xlfn.TEXTJOIN("-",TRUE,A1:A3)', result: '1-2-3' };
s1.getCell('C2').value = { formula: 'Otra!A1+1', result: 8 };
s1.getCell('C3').value = { formula: 'IFERROR(A1/0,"x")', result: 'x' };
s2.getCell('A1').value = 7;
const x2 = Buffer.from(await wb2.xlsx.writeBuffer());
writeFileSync(`${OUT}/formulas-excel.xlsx`, x2);
const r2 = await importAny('formulas-excel.xlsx', x2);
const d = r2.files[0];
ok(d.cells.B1 === '=A1*10', `B1 → ${d.cells.B1}`);
ok(d.cells.B2 === '=A2*10' && d.cells.B3 === '=A3*10', `compartidas → ${d.cells.B2} ${d.cells.B3}`);
ok(d.cells.C1 === '10', `BUSCARH no está: queda el valor → ${d.cells.C1}`);
ok(d.cells.D1 === '=BUSCARV(2;A1:B3;2;FALSO)' && d.cells.D2 === '=BUSCARX(3;A1:A3;B1:B3)' && d.cells.D3 === '=UNIRCADENAS("-";VERDADERO;A1:A3)', `v0.0.22 → ${d.cells.D1} ${d.cells.D2} ${d.cells.D3}`);
ok(d.cells.C2 === '8', `otra hoja: queda el valor → ${d.cells.C2}`);
ok(d.cells.C3 === '=SI.ERROR(A1/0;"x")', `C3 → ${d.cells.C3}`);
ok(r2.lost.some((t) => /2 fórmulas usan algo/.test(t)), `aviso de 2 fórmulas (${JSON.stringify(r2.lost)})`);

console.log(bad ? `HAY ${bad} ERRORES` : 'FÓRMULAS XLSX OK');
process.exit(bad ? 1 : 0);

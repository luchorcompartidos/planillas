// Etapa 3a (v0.0.15): la alineación (ha, va, wr) y lo inmovilizado (frz) van y vienen con el .xlsx.
// Uso: bash pruebas/xlsx/correr.sh pruebas/xlsx/alinear-inmovilizar.mjs   (deja /tmp/xlsx-salida/inmovilizar*.xlsx)
import { writeFileSync } from 'node:fs';
import { toXlsx, importAny } from './transfer.js';
const OUT = process.env.OUT || '/tmp/xlsx-salida';
let bad = 0;
const sk = (o) => JSON.stringify(o && Object.fromEntries(Object.keys(o).sort().map((k) => [k, o[k]])));
const ok = (cond, what) => { if (!cond) { bad++; console.log('MAL:', what); } else console.log('ok:', what); };
const base = { id: 'x', name: 'Alinear', created: 0, updated: 0, rows: 50, cols: 12, colW: {}, rowH: {} };

// 1) Alineación horizontal, vertical y ajustar texto + 2 filas y 1 columna inmovilizadas
const f1 = {
  ...base,
  cells: { A1: 'Izq', B1: 'Centro', C1: 'Der', A2: 'Arriba', B2: 'Medio', C2: 'texto largo que se ajusta', D5: 'x' },
  styles: { A1: { ha: 'left' }, B1: { ha: 'center' }, C1: { ha: 'right' }, A2: { va: 'top' }, B2: { va: 'middle', ha: 'center' }, C2: { wr: 1 } },
  frz: { r: 2, c: 1 },
};
const x1 = Buffer.from(await (await toXlsx(f1)).arrayBuffer());
writeFileSync(`${OUT}/inmovilizar.xlsx`, x1);
const b1 = (await importAny('inmovilizar.xlsx', x1)).files[0];
ok(JSON.stringify(b1.frz) === '{"r":2,"c":1}', `frz vuelve igual (${JSON.stringify(b1.frz)})`);
for (const k of Object.keys(f1.styles)) ok(sk(b1.styles[k]) === sk(f1.styles[k]), `estilo ${k} ${JSON.stringify(b1.styles[k])}`);
const lost = (await importAny('inmovilizar.xlsx', x1)).lost;
ok(!lost.some((t) => /inmoviliz/i.test(t)), `sin aviso de inmovilizadas (${JSON.stringify(lost)})`);

// 2) Solo la primera fila; solo la primera columna; ninguna ({ r: 0, c: 0 } = «Movilizar»)
for (const [frz, want] of [[{ r: 1, c: 0 }, '{"r":1,"c":0}'], [{ r: 0, c: 1 }, '{"r":0,"c":1}'], [{ r: 0, c: 0 }, undefined]]) {
  const f = { ...base, cells: { A1: 'a' }, styles: {}, frz };
  const buf = Buffer.from(await (await toXlsx(f)).arrayBuffer());
  const back = (await importAny('f.xlsx', buf)).files[0];
  ok(JSON.stringify(back.frz) === want, `frz ${JSON.stringify(frz)} → ${JSON.stringify(back.frz)}`);
}
// 3) Sin frz (planillas de antes): no se escribe views frozen
const f3 = { ...base, cells: { A1: 'a' }, styles: {} };
const b3 = (await importAny('f3.xlsx', Buffer.from(await (await toXlsx(f3)).arrayBuffer()))).files[0];
ok(b3.frz === undefined, 'sin frz no aparece frz');
console.log(bad ? `FALLARON ${bad}` : 'ALINEAR E INMOVILIZAR OK');
if (bad) process.exit(1);

// v0.2.3: formato condicional (sheet.cf) → .xlsx (conditionalFormatting) → de vuelta igual; lo que la app no maneja se avisa.
// Uso: bash pruebas/xlsx/correr.sh pruebas/xlsx/condicional.mjs   (deja /tmp/xlsx-salida/condicional.xlsx para openpyxl)
import { writeFileSync } from 'node:fs';
import { toXlsx, importAny } from './transfer.js';
const OUT = process.env.OUT || '/tmp/xlsx-salida';
let mal = 0;
const check = (n, ok, extra = '') => { if (!ok) mal++; console.log(`${ok ? 'OK ' : 'MAL'} ${n}${extra ? ` → ${extra}` : ''}`); };
const cf = [
  { id: 'a', r: 'A1:A10', t: 'gt', v: '10', bg: '#FFC7CE', fc: '#9C0006' },
  { id: 'b', r: 'A1:A10', t: 'bt', v: '1,5', v2: '3', b: 1 },
  { id: 'c', r: 'B1:B10', t: 'tx', v: 'pago', bg: '#C6EFCE' },
  { id: 'd', r: 'C1:C10', t: 'cs3', c1: '#5A8AC6', c2: '#FFFFFF', c3: '#F8696B' },
  { id: 'e', r: 'D1:D10', t: 'db', dc: '#63C384' },
  { id: 'f', r: 'A1:D10', t: 'fx', v: '=$B1="Pagado"', i: 1 },
  { id: 'g', r: 'A1:A10, C1:C10', t: 'top', v: '3', p: 1, fc: '#0070C0' },
  { id: 'h', r: 'B1:B10', t: 'dup', s: 1 },
  { id: 'i', r: 'A1:A10, C1:C10', t: 'uni', bg: '#FFEB9C' },
  { id: 'j', r: 'B1:B10', t: 'ts', v: 'Pa', fc: '#C00000' },
  { id: 'k', r: 'B1:B10', t: 'emp', bg: '#F2F2F2' },
];
const file = { id: 'x', name: 'Condicional', created: 0, updated: 0, rows: 10, cols: 4, cells: { A1: '12', B1: 'Pagado', C1: '3', D1: '4' }, styles: {}, colW: {}, rowH: {}, cf };
const x = await toXlsx(file);
const buf = Buffer.from(await x.arrayBuffer());
writeFileSync(`${OUT}/condicional.xlsx`, buf);
const back = await importAny('condicional.xlsx', buf, {});
const f = back.files[0];
const strip = (l) => (l || []).map(({ id, ...o }) => Object.fromEntries(Object.entries(o).sort()));
const want = strip(cf).map((o) => ({ ...o, r: o.r }));
const got = strip(f.cf);
check('vuelven las 11 reglas', got.length === 11, JSON.stringify(got.length));
for (let i = 0; i < want.length; i++) check(`regla ${want[i].t} igual`, JSON.stringify(got[i]) === JSON.stringify(want[i]), JSON.stringify(got[i]));
check('sin aviso de formato condicional', !back.lost.some((m) => /condicional/i.test(m)), JSON.stringify(back.lost));
console.log(mal ? `${mal} MAL` : 'todo OK');

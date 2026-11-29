// Prueba del paso 4b-2 (v0.0.23) en Node, sin nada más: series de rellenar (src/relleno.js) y mover referencias al
// cortar y pegar (moveRefs de src/formulas.js). Uso (desde la raíz del repo): node pruebas/formulas/relleno.mjs
import { fillLine } from '../../src/relleno.js';
import { moveRefs, offsetRefs } from '../../src/formulas.js';

let mal = 0; let ok = 0;
const eq = (name, got, want) => {
  const good = JSON.stringify(got) === JSON.stringify(want);
  if (good) ok++; else { mal++; console.log(`MAL ${name} → ${JSON.stringify(got)} (esperaba ${JSON.stringify(want)})`); }
};
const sh = { shift: (v, d) => offsetRefs(v, d, 0) };

// Números
eq('un número se copia', fillLine(['5'], 3, sh), ['5', '5', '5']);
eq('dos números: serie', fillLine(['1', '2'], 3, sh), ['3', '4', '5']);
eq('de a 10', fillLine(['10', '20', '30'], 2, sh), ['40', '50']);
eq('decreciente', fillLine(['10', '7'], 3, sh), ['4', '1', '-2']);
eq('coma decimal', fillLine(['0,5', '1'], 2, sh), ['1,5', '2']);
eq('punto decimal', fillLine(['0.1', '0.2'], 2, sh), ['0.3', '0.4']);
eq('tendencia (no pareja)', fillLine(['1', '2', '4'], 1, sh), [String(Number((5 / 6 + 1.5 * 3).toPrecision(15)))]);
eq('porcentaje se repite', fillLine(['10%', '20%'], 2, sh), ['10%', '20%']);
// Fechas
eq('una fecha: de a un día', fillLine(['30/12/2026'], 3, sh), ['31/12/2026', '01/01/2027', '02/01/2027']);
eq('de a una semana', fillLine(['01/03/2026', '08/03/2026'], 2, sh), ['15/03/2026', '22/03/2026']);
eq('de a un mes', fillLine(['15/01/2026', '15/02/2026'], 3, sh), ['15/03/2026', '15/04/2026', '15/05/2026']);
eq('fin de mes', fillLine(['31/01/2026', '28/02/2026'], 3, sh), ['31/03/2026', '30/04/2026', '31/05/2026']);
eq('31 + un mes no se pasa', fillLine(['31/01/2026', '31/03/2026'], 1, sh), ['31/05/2026']);
eq('de a un año', fillLine(['10/05/2024', '10/05/2025'], 1, sh), ['10/05/2026']);
eq('hora se repite', fillLine(['08:00'], 2, sh), ['08:00', '08:00']);
// Texto con número
eq('Item 1', fillLine(['Item 1'], 3, sh), ['Item 2', 'Item 3', 'Item 4']);
eq('Semana 02 (ceros)', fillLine(['Semana 02'], 2, sh), ['Semana 03', 'Semana 04']);
eq('de a 2', fillLine(['Lote 1', 'Lote 3'], 2, sh), ['Lote 5', 'Lote 7']);
eq('prefijos distintos se repiten', fillLine(['A1x', 'B2'], 2, sh), ['A1x', 'B2']);
eq('texto se repite en ciclo', fillLine(['Sí', 'No'], 5, sh), ['Sí', 'No', 'Sí', 'No', 'Sí']);
eq('con vacías se repite', fillLine(['1', '', '3'], 3, sh), ['1', '', '3']);
// Fórmulas
eq('fórmula se corre', fillLine(['=A1*2'], 3, sh), ['=A2*2', '=A3*2', '=A4*2']);
eq('fórmula con $', fillLine(['=A1*$B$1'], 2, sh), ['=A2*$B$1', '=A3*$B$1']);
eq('dos fórmulas en ciclo', fillLine(['=A1', '=B1'], 3, sh), ['=A3', '=B3', '=A5']);
eq('mezcla número y fórmula', fillLine(['1', '=A1+1'], 2, sh), ['1', '=A3+1']);
eq('a la derecha', fillLine(['=A1'], 2, { shift: (v, d) => offsetRefs(v, 0, d) }), ['=B1', '=C1']);
eq('sin series (Ctrl+D) copia', fillLine(['1', '2'], 2, { series: false, ...sh }), ['1', '2']);
eq('sin series fórmula se corre', fillLine(['=A1'], 1, { series: false, ...sh }), ['=A2']);

// Mover (cortar y pegar) A1:B2 → A5:B6 (4 filas abajo)
const S = { r1: 0, c1: 0, r2: 1, c2: 1 };
eq('ref a lo movido', moveRefs('=A1+B2*C3', S, 4, 0), '=A5+B6*C3');
eq('rango dentro', moveRefs('=SUMA(A1:B2)', S, 4, 0), '=SUMA(A5:B6)');
eq('rango que sobresale queda', moveRefs('=SUMA(A1:C3)', S, 4, 0), '=SUMA(A1:C3)');
eq('absoluta también se mueve', moveRefs('=$A$1', S, 4, 0), '=$A$5');
eq('lo tapado pasa a #¡REF!', moveRefs('=A5+1', S, 4, 0), '=#¡REF!+1');
eq('columna entera queda', moveRefs('=SUMA(A:A)', S, 4, 0), '=SUMA(A:A)');
eq('sin tocar lo movido queda igual', moveRefs('=C9*2', S, 4, 0), '=C9*2');
eq('a la derecha', moveRefs('=B2', S, 0, 3), '=E2');
eq('se solapa con el origen (1 fila abajo)', moveRefs('=A2+A3', S, 1, 0), '=A3+#¡REF!');
eq('dentro de un texto no', moveRefs('="A1"&A1', S, 4, 0), '="A1"&A5');
eq('sin mover', moveRefs('=A1', S, 0, 0), '=A1');

console.log(`${ok} bien, ${mal} mal`);
if (mal) process.exit(1);

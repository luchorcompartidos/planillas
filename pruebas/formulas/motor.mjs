// Prueba del motor de fórmulas (src/formulas.js) y de los formatos (src/formato.js), en Node, sin nada más (v0.0.18).
// Uso (desde la raíz del repo): node pruebas/formulas/motor.mjs
import { makeCalc, displayValue, valueText, translateFormula, shiftRefs, offsetRefs, FErr } from '../../src/formulas.js';
import { formatNumber, formatRaw, fmtGeneral, fromSpanishFmt } from '../../src/formato.js';

let mal = 0; let ok = 0;
const eq = (name, got, want) => {
  const g = got instanceof FErr ? got.code : got;
  const good = JSON.stringify(g) === JSON.stringify(want);
  if (good) ok++; else { mal++; console.log(`MAL ${name} → ${JSON.stringify(g)} (esperaba ${JSON.stringify(want)})`); }
};
const calc = (cells, k) => makeCalc(cells).get(k);
const f = (formula, extra = {}) => calc({ ...extra, Z99: formula }, 'Z99');

// Operadores y precedencia
eq('suma', f('=1+2*3'), 7);
eq('paréntesis', f('=(1+2)*3'), 9);
eq('potencia izq→der', f('=2^3^2'), 64);
eq('signo y potencia', f('=-2^2'), 4);
eq('porcentaje', f('=50%*10'), 5);
eq('coma decimal', f('=1,5*2'), 3);
eq('punto decimal', f('=1.5*2'), 3);
eq('división por cero', f('=1/0'), '#¡DIV/0!');
eq('& une', f('="a"&1,5&VERDADERO'), 'a1,5VERDADERO');
eq('comparación texto', f('="abc"="ABC"'), true);
eq('número < texto', f('=1<"a"'), true);
eq('<>', f('=2<>3'), true);
// Referencias
const C = { A1: '10', A2: '20', A3: 'hola', A4: '50%', B1: '=A1+A2', B2: '=B1*2', B3: '=$A$1+A$2', C1: '=C2', C2: '=C1', D1: '=A3+1', E1: '=SUMA(A1:A4)' };
const k = makeCalc(C);
eq('ref', k.get('B1'), 30);
eq('cadena', k.get('B2'), 60);
eq('absolutas', k.get('B3'), 30);
eq('circular', k.get('C1'), '#¡CIRCULAR!');
eq('texto + 1', k.get('D1'), '#¡VALOR!');
eq('suma rango (texto se saltea, 50% = 0,5)', k.get('E1'), 30.5);
eq('vacía = 0', f('=A9+1'), 1);
eq('columna entera', f('=SUMA(A:A)', { A1: '1', A2: '2', A50: '3' }), 6);
eq('filas enteras', f('=SUMA(1:2)', { A1: '1', B2: '2', A3: '5' }), 3);
eq('rango donde va uno', f('=A1:A2+1', { A1: '1', A2: '2' }), '#¡VALOR!');
// Funciones numéricas y lógicas
eq('PROMEDIO', f('=PROMEDIO(1;2;3;"x"&"")', {}), '#¡VALOR!');
eq('PROMEDIO rango', f('=PROMEDIO(A1:A3)', { A1: '1', A2: 'x', A3: '3' }), 2);
eq('PROMEDIO vacío', f('=PROMEDIO(A1:A3)'), '#¡DIV/0!');
eq('MIN MAX', f('=MIN(4;2;8)&"-"&MAX(4;2;8)'), '2-8');
eq('CONTAR', f('=CONTAR(A1:A4;5;"7";"x")', { A1: '1', A2: 'a', A4: '3' }), 4);
eq('CONTARA', f('=CONTARA(A1:A4)', { A1: '1', A2: 'a', A4: '3' }), 3);
eq('SI', f('=SI(A1>5;"grande";"chico")', { A1: '7' }), 'grande');
eq('SI sin falso', f('=SI(1>2;"x")'), false);
eq('SI perezoso', f('=SI(VERDADERO;1;1/0)'), 1);
eq('SI.ERROR', f('=SI.ERROR(1/0;"nada")'), 'nada');
eq('REDONDEAR', f('=REDONDEAR(2,345;2)'), 2.35);
eq('REDONDEAR negativo', f('=REDONDEAR(-2,5;0)'), -3);
eq('REDONDEAR -1', f('=REDONDEAR(1234;-2)'), 1200);
eq('Y O NO', f('=Y(1;VERDADERO)&O(0;FALSO)&NO(0)'), 'VERDADEROFALSOVERDADERO');
eq('ENTERO ABS', f('=ENTERO(-2,5)+ABS(-3)'), 0);
eq('inglés', f('=sum(1,5;2)'), 3.5);
eq('función que no existe', f('=BUSCARH(1;A1:B2;2)'), '#¿NOMBRE?');
eq('nombre suelto', f('=hola+1'), '#¿NOMBRE?');
eq('mal escrita', f('=SUMA(1;2'), '#¡ERROR!');
eq('sobra', f('=1+2)'), '#¡ERROR!');
eq('otra hoja', f('=Hoja2!A1'), '#¡REF!');
// Funciones de texto
eq('LARGO', f('=LARGO("Buenos Aires")'), 12);
eq('CONCATENAR', f('=CONCATENAR(A1;" ";A2;A3:A4)', { A1: 'Juan', A2: 'Pérez', A3: '!', A4: '?' }), 'Juan Pérez!?');
eq('IZQUIERDA', f('=IZQUIERDA("Planillas";4)'), 'Plan');
eq('IZQUIERDA 1', f('=IZQUIERDA("Planillas")'), 'P');
eq('DERECHA', f('=DERECHA("Planillas";3)'), 'las');
eq('DERECHA 0', f('=DERECHA("abc";0)'), '');
eq('EXTRAE', f('=EXTRAE("Planillas";3;4)'), 'anil');
eq('EXTRAE mal', f('=EXTRAE("abc";0;1)'), '#¡VALOR!');
eq('MAYUSC', f('=MAYUSC("ñandú")'), 'ÑANDÚ');
eq('MINUSC', f('=MINUSC("ÁRBOL")'), 'árbol');
eq('NOMPROPIO', f('=NOMPROPIO("josé de san martín")'), 'José De San Martín');
eq('ESPACIOS', f('=ESPACIOS("  hola    mundo  ")'), 'hola mundo');
eq('SUSTITUIR', f('=SUSTITUIR("a-b-c";"-";"/")'), 'a/b/c');
eq('SUSTITUIR 2da', f('=SUSTITUIR("a-b-c";"-";"/";2)'), 'a-b/c');
eq('ENCONTRAR', f('=ENCONTRAR("n";"Banana")'), 3);
eq('ENCONTRAR mayúsc', f('=ENCONTRAR("B";"banana")'), '#¡VALOR!');
eq('ENCONTRAR desde', f('=ENCONTRAR("n";"Banana";4)'), 5);
eq('HALLAR', f('=HALLAR("B";"banana")'), 1);
eq('HALLAR comodín', f('=HALLAR("n?n";"banana")'), 3);
eq('HALLAR *', f('=HALLAR("b*a";"xxbanana")'), 3);
eq('REPETIR', f('=REPETIR("ab";3)'), 'ababab');
eq('TEXTO miles', f('=TEXTO(1234,5;"#.##0,00")'), '1.234,50');
eq('TEXTO %', f('=TEXTO(0,256;"0,0%")'), '25,6%');
eq('TEXTO fecha', f('=TEXTO(A1;"dd/mm/aaaa")', { A1: '25/12/2026' }), '25/12/2026');
eq('TEXTO mes', f('=TEXTO(A1;"d \\de mmmm")', { A1: '5/3/2026' }), '5 de marzo');
eq('TEXTO texto', f('=TEXTO("hola";"0")'), 'hola');
eq('VALOR', f('=VALOR("1.234,5")+VALOR("3")+VALOR("$ 10")'), 1247.5);
eq('VALOR mal', f('=VALOR("abc")'), '#¡VALOR!');
eq('fecha + 1', f('=A1+1', { A1: '31/12/2026' }) > 46000, true);
// Mostrar y texto lógico
eq('valueText', valueText(1234.5), '1234.5');
eq('display general', displayValue(1234.5), '1234,5');
eq('display nf', displayValue(1234.5, '#,##0.00'), '1.234,50');
eq('display error', displayValue(new FErr('#¡REF!')), '#¡REF!');
eq('general grande', fmtGeneral(123456789012), '1,23457E+11');
eq('general 1/3', fmtGeneral(1 / 3), '0,3333333333');
// Formatos
eq('nf 0', formatNumber(2.5, '0'), '3');
eq('nf 0.00', formatNumber(-1234.567, '#,##0.00'), '-1.234,57');
eq('nf neg ()', formatNumber(-5, '#,##0;(#,##0)'), '(5)');
eq('nf cero', formatNumber(0, '0;-0;"-"'), '-');
eq('nf moneda', formatNumber(1500, '"$ "#,##0.00'), '$ 1.500,00');
eq('nf moneda [$]', formatNumber(1500, '[$$-2C0A] #,##0'), '$ 1.500');
eq('nf euro', formatNumber(9.9, '#,##0.00 [$€-C0A]'), '9,90 €');
eq('nf rojo', formatNumber(-3, '0;[Red]-0'), '-3');
eq('nf %', formatNumber(0.125, '0.0%'), '12,5%');
eq('nf # opcional', formatNumber(3.1, '0.0#'), '3,1');
eq('nf E', formatNumber(12345, '0.00E+00'), '1,23E+04');
eq('nf fecha', formatNumber(46016, 'dd/mm/yyyy'), '25/12/2025');
eq('nf fecha larga', formatNumber(46016, 'dddd d "de" mmmm "de" yyyy'), 'jueves 25 de diciembre de 2025');
eq('nf mmm-yy', formatNumber(46016, 'mmm-yy'), 'dic-25');
eq('nf hora', formatNumber(0.5 + 1 / 48, 'hh:mm'), '12:30');
eq('nf AM/PM', formatNumber(0.75, 'h:mm AM/PM'), '6:00 p. m.');
eq('nf [h]', formatNumber(1.5, '[h]:mm'), '36:00');
eq('nf 14 (mm-dd-yy)', formatNumber(46016, 'mm-dd-yy'), '25/12/2025');
eq('raw número', formatRaw('1234.5', '#,##0.00'), '1.234,50');
eq('raw %', formatRaw('50%', '0.00%'), '50,00%');
eq('raw fecha', formatRaw('25/12/2025', 'd-mmm'), '25-dic');
eq('raw texto', formatRaw('hola', '#,##0.00'), 'hola');
eq('raw texto @', formatRaw('7', '"Cód. "@'), '7');
eq('raw General', formatRaw('1.5', 'General'), '1.5');
eq('fmt es→Excel', fromSpanishFmt('#.##0,00 "a.b"'), '#,##0.00 "a.b"');
// Traducir
eq('a inglés', translateFormula('=SI(A1>1,5;SUMA(A1:B2);"x;y")', 'en'), 'IF(A1>1.5,SUM(A1:B2),"x;y")');
eq('a castellano', translateFormula('IF(A1>1.5,SUM(A1:B2),"x,y")', 'es'), '=SI(A1>1,5;SUMA(A1:B2);"x,y")');
eq('a castellano bool/err', translateFormula('IFERROR(A1,#N/A)&TRUE', 'es'), '=SI.ERROR(A1;#N/D)&VERDADERO');
eq('no soportada', translateFormula('HLOOKUP(1,A1:B2,2)', 'es'), null);
eq('otra hoja', translateFormula('Sheet2!A1+1', 'es'), null);
eq('_xlfn', translateFormula('_xlfn.XMATCH(1,A1:A2)', 'es'), null);
// Mover referencias
eq('insertar fila', shiftRefs('=A1+A5+$A$7', 'r', 2, 1), '=A1+A6+$A$8');
eq('borrar fila', shiftRefs('=A1+A3+A5', 'r', 2, -1), '=A1+#¡REF!+A4');
eq('rango crece', shiftRefs('=SUMA(A1:A5)', 'r', 2, 1), '=SUMA(A1:A6)');
eq('rango achica', shiftRefs('=SUMA(A1:A5)', 'r', 4, -1), '=SUMA(A1:A4)');
eq('rango de una borrada', shiftRefs('=SUMA(B3:B3)', 'r', 2, -1), '=SUMA(#¡REF!)');
eq('insertar columna', shiftRefs('=B1&C1', 'c', 1, 1), '=C1&D1');
eq('columnas enteras', shiftRefs('=SUMA(B:C)', 'c', 0, 1), '=SUMA(C:D)');
eq('filas al mover columnas', shiftRefs('=SUMA(1:2)', 'c', 0, 1), '=SUMA(1:2)');
eq('copiar abajo', offsetRefs('=A1*$B$1+B$1', 1, 0), '=A2*$B$1+B$1');
eq('copiar derecha', offsetRefs('=SUMA(A1:A3)+$A1', 0, 1), '=SUMA(B1:B3)+$A1');
eq('copiar fuera', offsetRefs('=A1', -1, 0), '=#¡REF!');
eq('texto con A1 no cambia', shiftRefs('="A1"&A1', 'r', 0, 1), '="A1"&A2');
// Cadena larga hacia abajo (no se pasa del límite de llamadas)
const big = { A1: '1' };
for (let r = 2; r <= 5000; r++) big[`A${r}`] = `=A${r - 1}+1`;
eq('cadena de 5000', makeCalc(big).get('A5000'), 5000);
console.log(`${mal ? 'HAY ERRORES' : 'TODO OK'} (${ok} bien, ${mal} mal)`);
process.exit(mal ? 1 : 0);

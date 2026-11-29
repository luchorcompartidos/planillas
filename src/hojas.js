// Varias hojas por archivo (paso 9, 3c-3b-1, v0.0.27). Sin nada del navegador: se prueba en Node (pruebas/hojas/hojas.mjs).
//
// Archivo guardado (store.js, nube.js, hoja-y.js): lo de arriba es SIEMPRE la primera hoja creada (id '0'), así los
// archivos de antes (una sola hoja) no cambian y una versión vieja de la app sigue viendo la primera hoja.
//   { id, name, created, updated, …HF de la hoja '0', hn: nombre de la hoja '0' (sin = 'Hoja1'), ho: su orden (sin = 0),
//     hojas: [{ id, n: nombre, o: orden, …HF }] las demás }
// En memoria (main.js, «sheet»): lo de arriba es la hoja que se está viendo (ha), así todo main.js sigue igual; las demás
// esperan en sheet.hojas (la lista entera, también la '0'; la que se ve, solo con id, n y o).
// toWork() pasa de guardado a memoria y toStored() de memoria a guardado.
export const HF = ['rows', 'cols', 'cells', 'styles', 'colW', 'rowH', 'frz', 'tipos', 'merges', 'vista', 'view'];
export const H0 = '0';
export const NAME0 = 'Hoja1';
export const NAME_MAX = 31; // como Excel
const BAD = /[:\\/?*[\]]/; // caracteres que Excel no deja en el nombre de una hoja

const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : 0);
// Orden de las pestañas: por «o»; si empatan (dos dispositivos agregaron una a la vez), por id (igual en todos lados)
export function sortHojas(list) {
  return list.slice().sort((a, b) => num(a.o) - num(b.o) || (a.id === H0 ? -1 : b.id === H0 ? 1 : a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
const extras = (f) => (Array.isArray(f.hojas) ? f.hojas.filter((h) => h && h.id && h.id !== H0) : []);

// Lista de hojas (id, n, o), en orden, de un archivo guardado o en memoria
export function hojasOf(f) {
  if (!f) return [];
  if (f.ha !== undefined && Array.isArray(f.hojas)) return sortHojas(f.hojas.map((h) => ({ id: h.id, n: h.n || (h.id === H0 ? NAME0 : 'Hoja'), o: num(h.o) })));
  const l = [{ id: H0, n: f.hn || NAME0, o: num(f.ho) }];
  for (const h of extras(f)) l.push({ id: h.id, n: h.n || 'Hoja', o: num(h.o) });
  return sortHojas(l);
}
export const countHojas = (f) => (f ? 1 + extras(f).length : 0);

// Guardado → memoria, mostrando la hoja «want» (si no está: la primera de la lista)
export function toWork(stored, want = null) {
  const w = { ...stored };
  delete w.hn; delete w.ho;
  const ex = extras(stored);
  const zero = { id: H0, n: stored.hn || NAME0, o: num(stored.ho) };
  const list = hojasOf(stored);
  const act = want && list.some((h) => h.id === want) ? want : list[0].id;
  if (act === H0) {
    w.hojas = [zero, ...ex.map((h) => ({ ...h }))];
    w.ha = H0;
    return w;
  }
  for (const k of HF) { if (stored[k] !== undefined) zero[k] = stored[k]; delete w[k]; }
  const a = ex.find((h) => h.id === act);
  for (const k of HF) if (a[k] !== undefined) w[k] = a[k];
  w.hojas = [zero, ...ex.map((h) => (h.id === act ? { id: h.id, n: h.n, o: h.o } : { ...h }))];
  w.ha = act;
  return w;
}

// Memoria → guardado (copia superficial: no cambia «w»)
export function toStored(w) {
  if (!w || w.ha === undefined || !Array.isArray(w.hojas)) return w;
  const act = w.ha;
  const s = { ...w };
  delete s.ha; delete s.hojas;
  const zero = w.hojas.find((h) => h.id === H0) || { id: H0 };
  const ex = [];
  for (const h of w.hojas) {
    if (!h || h.id === H0) continue;
    if (h.id === act) {
      const e = { id: h.id, n: h.n, o: h.o };
      for (const k of HF) if (w[k] !== undefined) e[k] = w[k];
      ex.push(e);
    } else ex.push(h);
  }
  if (act !== H0) for (const k of HF) { delete s[k]; if (zero[k] !== undefined) s[k] = zero[k]; }
  if (zero.n && zero.n !== NAME0) s.hn = zero.n;
  if (num(zero.o)) s.ho = num(zero.o);
  if (ex.length) s.hojas = ex;
  return s;
}

// Nombre válido para una hoja (como Excel: no vacío, hasta 31 letras, sin : \ / ? * [ ] y sin repetir).
// Devuelve { name } o { error }.
export function checkName(list, raw, exceptId = null) {
  const name = String(raw == null ? '' : raw).trim();
  if (!name) return { error: 'Escribí un nombre.' };
  if (name.length > NAME_MAX) return { error: `Hasta ${NAME_MAX} letras.` };
  if (BAD.test(name)) return { error: 'Sin estos caracteres: : \\ / ? * [ ]' };
  if (name.charAt(0) === "'" || name.charAt(name.length - 1) === "'") return { error: 'Sin comilla simple al principio ni al final.' };
  const low = name.toLowerCase();
  if (list.some((h) => h.id !== exceptId && String(h.n).toLowerCase() === low)) return { error: `Ya hay una hoja «${name}».` };
  return { name };
}
// «Hoja2», «Hoja3», … (el primero libre)
export function nextName(list) {
  const used = new Set(list.map((h) => String(h.n).toLowerCase()));
  let i = list.length + 1;
  while (used.has(`hoja${i}`)) i++;
  return `Hoja${i}`;
}
export const nextOrder = (list) => list.reduce((m, h) => Math.max(m, num(h.o)), 0) + 1;

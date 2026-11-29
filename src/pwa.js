// Windows (y cualquier PC) como PWA (paso 11, v0.0.21): instalar Planillas desde Edge o Chrome como app con ventana
// propia, y los atajos del ícono (manifest.webmanifest → shortcuts: ?accion=nueva | planillas).
// En el APK no hace nada (ya es una app).
import { isNative } from './native.js';

let deferred = null; // evento beforeinstallprompt guardado (Edge/Chrome lo mandan si la app se puede instalar)

// Abierta como app instalada (ventana propia, sin barra de direcciones)
export function isInstalled() {
  try {
    return matchMedia('(display-mode: standalone)').matches || matchMedia('(display-mode: window-controls-overlay)').matches
      || matchMedia('(display-mode: minimal-ui)').matches || navigator.standalone === true;
  } catch { return false; }
}
// Ofrecer «Instalar como app»: en la web, si no está abierta como app
export const canOfferInstall = () => !isNative && !isInstalled();

export function initPwa({ snack, onAction }) {
  const mark = () => document.documentElement.classList.toggle('pwa', !isNative && isInstalled());
  mark();
  if (isNative) return;
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); deferred = e; });
  window.addEventListener('appinstalled', () => {
    deferred = null;
    snack('Planillas quedó instalada: se abre desde el menú Inicio, la barra de tareas o el escritorio');
  });
  try { matchMedia('(display-mode: standalone)').addEventListener('change', mark); } catch { /* navegador viejo */ }

  // Atajos del ícono. Al abrir: la acción viene en la dirección (?accion=…) y se saca de la barra.
  // Con la app ya abierta (launch_handler focus-existing): llega por launchQueue. La primera entrega de launchQueue
  // es la misma apertura: no se repite.
  const first = location.href;
  const actionOf = (url) => { try { return new URL(url, location.href).searchParams.get('accion'); } catch { return null; } };
  const a = actionOf(first);
  if (a) {
    try { history.replaceState(null, '', location.pathname + location.hash); } catch { /* nada */ }
    onAction(a);
  }
  let firstLaunch = true;
  if ('launchQueue' in window) {
    try {
      window.launchQueue.setConsumer((p) => {
        const url = p && p.targetURL;
        const skip = firstLaunch && (!url || url === first);
        firstLaunch = false;
        if (skip || !url) return;
        const x = actionOf(url);
        if (x) onAction(x);
      });
    } catch { /* nada */ }
  }
}

// Botón «Instalar como app…»: el cuadro del navegador si se puede; si no, cómo hacerlo a mano
export async function installApp({ openDialog, esc }) {
  if (deferred) {
    const e = deferred; deferred = null;
    try {
      await e.prompt();
      const r = await e.userChoice;
      if (r && r.outcome === 'accepted') return 'ok';
      deferred = e; // se puede volver a ofrecer
      return 'no';
    } catch { /* sigue con las instrucciones */ }
  }
  const ua = navigator.userAgent;
  const edge = /Edg\//.test(ua); const android = /Android/.test(ua);
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const chromium = /Chrome\//.test(ua) && !/OPR\//.test(ua);
  let how;
  if (android) how = '<p>En el celular o la tablet conviene el <b>APK</b> (tocá el número de versión, arriba → «Changelog»: cada Release trae el instalador). Para la web como app: Chrome → ⋮ → <b>Agregar a la pantalla principal</b> o <b>Instalar aplicación</b>.</p>';
  else if (ios) how = '<p>En Safari: botón Compartir → <b>Agregar a inicio</b>.</p>';
  else if (edge) how = '<p>En Edge: menú <b>⋯</b> → <b>Aplicaciones</b> → <b>Instalar este sitio como una aplicación</b> (o el ícono de instalar a la derecha de la barra de direcciones).</p>';
  else if (chromium) how = '<p>En Chrome: el ícono de instalar a la derecha de la barra de direcciones, o <b>⋮</b> → <b>Transmitir, guardar y compartir</b> → <b>Instalar página como aplicación</b>.</p>';
  else how = '<p>Este navegador no instala apps web. Abrí Planillas en <b>Edge</b> o <b>Chrome</b> y elegí «Instalar como app» desde este mismo menú.</p>';
  openDialog('Instalar como app', `${how}
    <p>Queda con su ícono en el menú Inicio y en la barra de tareas, abre en su propia ventana y anda sin conexión. Es la misma cuenta y las mismas planillas que en la web (en ${esc(location.host)}).</p>
    <p class="dialog-sub">Si ya está instalada, el navegador muestra «Abrir en la aplicación» en la barra de direcciones.</p>`);
  return 'manual';
}

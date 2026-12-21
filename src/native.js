// Integración con Android (copiado y achicado de ANote...). En la web estas funciones no hacen nada.
import { Capacitor, registerPlugin } from '@capacitor/core';
import { App } from '@capacitor/app';
import { Keyboard } from '@capacitor/keyboard';
import { StatusBar, Style } from '@capacitor/status-bar';

export const isNative = Capacitor.isNativePlatform();
const safe = (p) => { try { p?.catch?.(() => {}); } catch { /* nada */ } };

export function initNative({ onBack }) {
  document.documentElement.classList.toggle('native', isNative);
  if (!isNative) return;
  App.addListener('backButton', () => onBack());
  safe(StatusBar.setOverlaysWebView({ overlay: false }));
  // Con el teclado abierto se esconde la barra inferior (deja más lugar a la grilla)
  safe(Keyboard.addListener('keyboardWillShow', () => document.documentElement.classList.add('kb-open')));
  safe(Keyboard.addListener('keyboardWillHide', () => document.documentElement.classList.remove('kb-open')));
}

// App Links (v0.0.13): el link https://luchorcompartidos.github.io/planillas/#/planilla/… tocado en otra app abre el
// APK. Con la app cerrada llega en getLaunchUrl(); con la app abierta, en appUrlOpen (MainActivity es singleTask).
export function onAppLink(cb) {
  if (!isNative) return;
  const take = (url) => { if (url && /\/planillas\b/.test(url)) { try { cb(url); } catch (e) { console.warn('Link', e); } } };
  safe(App.addListener('appUrlOpen', (e) => take(e?.url)));
  try { App.getLaunchUrl().then((r) => take(r?.url)).catch(() => {}); } catch { /* nada */ }
}

export function setStatusBar(hexColor, dark) {
  if (!isNative) return;
  safe(StatusBar.setStyle({ style: dark ? Style.Dark : Style.Light }));
  safe(StatusBar.setBackgroundColor({ color: hexColor }));
}

export function minimizeApp() {
  if (!isNative) return;
  App.minimizeApp().catch(() => App.exitApp());
}

// Android y WebView (Chromium) del equipo: sirve para saber si una tablet vieja tiene la WebView actualizada.
export function deviceInfo() {
  const ua = navigator.userAgent;
  const android = (/Android ([\d.]+)/.exec(ua) || [])[1];
  const chrome = (/Chrome\/(\d+)/.exec(ua) || [])[1];
  if (!android) return '';
  return `Android ${android}${chrome ? ` · ${isNative ? 'WebView' : 'Chrome'} ${chrome}` : ''}`;
}

// Entregar un archivo exportado: en la web se descarga; en Android se guarda en el caché de la app y se abre
// "Guardar o enviar" (Drive, Archivos, WhatsApp, correo…), como en ANote... Devuelve 'downloaded', 'shared' o 'cancel'.
const blobToBase64 = (blob) => new Promise((resolve, reject) => {
  const r = new FileReader();
  r.onload = () => resolve(String(r.result).split(',')[1]);
  r.onerror = () => reject(r.error);
  r.readAsDataURL(blob);
});
export async function deliverFile(filename, blob) {
  if (isNative) {
    const { Filesystem, Directory } = await import('@capacitor/filesystem');
    const { Share } = await import('@capacitor/share');
    const res = await Filesystem.writeFile({ path: filename, data: await blobToBase64(blob), directory: Directory.Cache });
    try {
      await Share.share({ title: filename, dialogTitle: 'Guardar o enviar', files: [res.uri] });
    } catch (e) {
      if (/cancel/i.test(e?.message || '')) return 'cancel';
      throw e;
    }
    return 'shared';
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
  return 'downloaded';
}

// Portapapeles del sistema (copiar y pegar celdas). En el APK se usa el plugin propio "Portapapeles"
// (android-extra/java/PortapapelesPlugin.java, copiado de ANote...): la WebView no deja leer el portapapeles
// desde JavaScript. ClipboardManager existe desde Android 3: anda en Android 5.
const Portapapeles = registerPlugin('Portapapeles');
// quiet (v0.1.2): sin el último recurso (un cuadro de texto oculto con «copiar»), que le saca el foco a lo que se está
// escribiendo; para copiar mientras se edita (cálculo parcial de la barra de fórmula)
export async function clipboardWrite(text, { quiet = false } = {}) {
  if (isNative) {
    try { await Portapapeles.escribir({ texto: text }); return true; } catch { /* se prueba lo de la web */ }
  }
  try { await navigator.clipboard.writeText(text); return true; } catch { /* sin permiso */ }
  if (quiet) return false;
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;';
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch { return false; }
}
// Texto del portapapeles, o null si no se puede leer (en la web, el navegador puede pedir permiso o negarlo).
export async function clipboardRead() {
  if (isNative) {
    try { const r = await Portapapeles.leer(); return r?.texto ?? ''; } catch { /* se prueba lo de la web */ }
  }
  try { return await navigator.clipboard.readText(); } catch { return null; }
}
// v0.3.4: la versión «con formato» (HTML) del portapapeles, para armar las tablas copiadas de ANote..., páginas web,
// Word o Google Docs, que en el texto ponen una celda por renglón. Solo en la web (el plugin del APK lee solo texto);
// null si el navegador no la da (sin permiso, navegador viejo o no hay HTML).
export async function clipboardReadHtml() {
  if (isNative || !navigator.clipboard?.read) return null;
  try {
    for (const it of await navigator.clipboard.read()) {
      if (it.types.includes('text/html')) return await (await it.getType('text/html')).text();
    }
  } catch { /* sin permiso */ }
  return null;
}

// Enviar un link (v0.0.12): en Android, el menú «Compartir» del sistema (@capacitor/share, ya instalado); en la web,
// navigator.share si está (celulares). Devuelve false si no hay cómo (la PC: queda «Copiar link»).
export const canShareText = () => isNative || typeof navigator.share === 'function';
export async function shareText(title, text, url) {
  try {
    if (isNative) {
      const { Share } = await import('@capacitor/share');
      await Share.share({ title, text, url, dialogTitle: 'Enviar link' });
      return true;
    }
    if (typeof navigator.share === 'function') { await navigator.share({ title, text, url }); return true; }
  } catch { /* cancelado */ }
  return false;
}

/* ---------- Actualizaciones del APK (v0.3.0, copiado de ANote... v0.7.5) ---------- */
// Plugin propio «Actualizador» (android-extra/java/ActualizadorPlugin.java): baja el .apk de la Release dentro de la
// app (sin el navegador), lo verifica (que sea Planillas y de esa versión) y abre el instalador de Android, que siempre
// pide confirmar. La lógica de cuándo buscar y cuándo bajar está en actualizar.js.
const Actualizador = isNative ? registerPlugin('Actualizador') : null;
export const apkUpdater = Actualizador && {
  estado: () => Actualizador.estado(),
  descargar: (o) => Actualizador.descargar(o),
  cancelar: () => Actualizador.cancelar(),
  instalar: (o) => Actualizador.instalar(o),
  limpiar: () => Actualizador.limpiar(),
  onProgreso(cb) {
    const h = Actualizador.addListener('progreso', cb);
    return () => { Promise.resolve(h).then((x) => x?.remove?.()).catch(() => {}); };
  },
};

// Al volver a la app (APK): además de visibilitychange, por si la WebView no lo avisa en algún equipo.
export function onAppResume(cb) {
  if (isNative) safe(App.addListener('resume', cb));
}

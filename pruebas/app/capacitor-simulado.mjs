// Reemplaza los módulos de @capacitor/* en la prueba (la app corre como web).
// Desde la v0.0.13 puede simular el APK: si la prueba define `window.__capsim = { nativo: true, launchUrl }` antes de
// cargar la página (evaluateOnNewDocument), isNativePlatform() da true, getLaunchUrl() devuelve launchUrl y los
// listeners de App quedan en `__capsim.listeners` (la prueba dispara appUrlOpen con ellos).
const sim = () => globalThis.__capsim || {};
export const Capacitor = { isNativePlatform: () => !!sim().nativo, getPlatform: () => (sim().nativo ? 'android' : 'web') };
const nada = () => Promise.resolve();
export const App = {
  addListener: (ev, cb) => {
    const s = sim();
    if (s.nativo) { s.listeners = s.listeners || {}; (s.listeners[ev] = s.listeners[ev] || []).push(cb); }
    return Promise.resolve({ remove: nada });
  },
  getLaunchUrl: () => Promise.resolve(sim().launchUrl ? { url: sim().launchUrl } : undefined),
  minimizeApp: nada, exitApp: nada,
};
export const Keyboard = { addListener: nada };
export const StatusBar = { setOverlaysWebView: nada, setStyle: nada, setBackgroundColor: nada };
export const Style = { Dark: 'DARK', Light: 'LIGHT' };
export const Filesystem = { writeFile: nada };
export const Directory = { Cache: 'CACHE' };
export const Share = { share: nada };
export const registerPlugin = () => ({ escribir: () => Promise.reject(new Error('web')), leer: () => Promise.reject(new Error('web')) });

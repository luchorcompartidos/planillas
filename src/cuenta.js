// Cuenta (Etapa 2a): inicio de sesión con correo y contraseña de Firebase, la misma cuenta de ANote...
// (proyecto notas-pro-2026). El SDK web de Firebase Auth hace el inicio de sesión en la web y en el APK.
// Google (v0.0.20, como ANote...): en la web, ventana de Google (signInWithPopup, con el resolver de ventanas
// pasado solo en esa llamada: así el iframe de Firebase no se carga al abrir la app); en el APK, Google bloquea
// iniciar sesión dentro del WebView: el plugin @capacitor-firebase/authentication (skipNativeAuth) trae la
// credencial de Google con el inicio nativo de Android y se pasa al SDK web (signInWithCredential).
// Firestore (la nube de las planillas, desde la v0.0.10) está en nube.js; no se toca directory/{uid} de ANote....
// Copiado y achicado de src/firebase.js del repo notas.
import { initializeApp } from 'firebase/app';
import {
  initializeAuth, indexedDBLocalPersistence, browserLocalPersistence, EmailAuthProvider,
  GoogleAuthProvider, signInWithPopup, signInWithCredential, browserPopupRedirectResolver,
  signInWithEmailAndPassword, createUserWithEmailAndPassword, sendEmailVerification, sendPasswordResetEmail,
  updateProfile, reload, reauthenticateWithCredential, updatePassword, onAuthStateChanged, signOut,
} from 'firebase/auth';
import { Capacitor } from '@capacitor/core';
import { firebaseConfig } from './firebase-config.js';

const native = Capacitor.isNativePlatform();
// Un plugin de Capacitor nunca se devuelve dentro de una promesa (se toma como "thenable" y la llamada queda
// colgada): se devuelve el módulo y se usa el plugin desde ahí (trampa conocida de ANote...).
const nativeAuthModule = () => import('@capacitor-firebase/authentication');

let auth = null;
let app = null;
export const fbApp = () => { fbAuth(); return app; }; // para Firestore (nube.js)
// Sin resolver de ventanas emergentes (no hace falta para correo y contraseña): no carga el iframe de
// Firebase, que dentro del WebView del APK no anda. La sesión queda en IndexedDB (o localStorage).
export function fbAuth() {
  if (!auth) {
    app = initializeApp(firebaseConfig);
    auth = initializeAuth(app, { persistence: [indexedDBLocalPersistence, browserLocalPersistence] });
    auth.languageCode = 'es'; // correos de verificación y de recuperación en castellano
  }
  return auth;
}

export const watchAuth = (cb) => onAuthStateChanged(fbAuth(), cb);
export const currentUser = () => fbAuth().currentUser;

// Al tocar el link del correo, la página de Firebase ofrece "Continuar" y vuelve a Planillas.
const ACTION_SETTINGS = { url: 'https://luchorcompartidos.github.io/planillas/' };
async function withAction(fn) {
  try { return await fn(ACTION_SETTINGS); } catch (e) {
    if (/unauthorized-continue-uri|invalid-continue-uri|missing-continue-uri/.test(e?.code || '')) return fn(undefined);
    throw e;
  }
}

export const norm = (e) => String(e || '').trim().toLowerCase();
const providerIds = (user) => (user?.providerData || []).map((p) => p.providerId);
export const hasGoogle = (user) => providerIds(user).includes('google.com');
export const hasPassword = (user) => providerIds(user).includes('password');

// ---------- Google (v0.0.20) ----------
// Credencial de Google con el inicio de sesión nativo de Android (solo en el APK). Primero el método nuevo
// (Credential Manager); si falla por otra cosa que no sea cancelar (por ejemplo, Play services viejo en
// Android 5), el clásico con el selector de cuentas.
async function nativeGoogleCredential() {
  const { FirebaseAuthentication } = await nativeAuthModule();
  let res;
  try {
    res = await FirebaseAuthentication.signInWithGoogle({ useCredentialManager: true });
  } catch (e1) {
    if (/cancel/i.test(String(e1?.message || '')) && !/no credential/i.test(String(e1?.message || ''))) throw Object.assign(e1, { google: true });
    console.warn('Credential Manager falló, se prueba el método clásico', e1);
    try {
      res = await FirebaseAuthentication.signInWithGoogle({ useCredentialManager: false });
    } catch (e2) {
      e2.message = `${e2?.message || e2} (antes, método nuevo: ${e1?.message || e1})`;
      throw Object.assign(e2, { google: true });
    }
  }
  const idToken = res?.credential?.idToken;
  if (!idToken) throw Object.assign(new Error('Google no devolvió el token'), { code: 'auth/no-id-token' });
  return GoogleAuthProvider.credential(idToken);
}

export async function signInGoogle() {
  if (native) return signInWithCredential(fbAuth(), await nativeGoogleCredential());
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: 'select_account' });
  return signInWithPopup(fbAuth(), provider, browserPopupRedirectResolver);
}

// Con qué se inició ESTA sesión ('password' o 'google.com'), del token.
export async function signInProvider(user = currentUser()) {
  try { return (await user.getIdTokenResult()).signInProvider || ''; } catch { return ''; }
}

export const signInEmail = (email, password) => signInWithEmailAndPassword(fbAuth(), norm(email), password);

export async function signUpEmail(name, email, password) {
  const cred = await createUserWithEmailAndPassword(fbAuth(), norm(email), password);
  try { await updateProfile(cred.user, { displayName: name }); } catch (e) { console.warn('Nombre visible', e); }
  try { await sendVerification(cred.user); } catch (e) { console.warn('Correo de verificación', e); }
  return cred;
}

export const sendVerification = (user = currentUser()) => withAction((s) => sendEmailVerification(user, s));
export const resetPassword = (email) => withAction((s) => sendPasswordResetEmail(fbAuth(), norm(email), s));
export const setDisplayName = (name) => updateProfile(currentUser(), { displayName: name });

// Vuelve a leer la cuenta del servidor (por ejemplo, para ver si ya verificó el correo).
export async function refreshUser() {
  const user = currentUser();
  if (!user) return null;
  await reload(user);
  await user.getIdToken(true);
  return currentUser();
}

// Cambiar la contraseña: se confirma la actual (reautenticar) y se pone la nueva. Firebase cierra las sesiones de
// los otros dispositivos (al renovar su token, hasta 1 hora), también las de ANote...: es la misma cuenta.
export async function changePassword(current, next) {
  const user = currentUser();
  const email = norm((user.providerData || []).find((p) => p.providerId === 'password')?.email || user.email);
  await reauthenticateWithCredential(user, EmailAuthProvider.credential(email, current));
  await updatePassword(user, next);
  await user.getIdToken(true);
  return currentUser();
}

// Contraseña fuerte (la misma regla que ANote...): 10 caracteres o más, con letras y números, sin el correo.
export function passwordProblem(password, email = '') {
  const p = String(password || '');
  if (p.length < 10) return 'La contraseña tiene que tener 10 caracteres o más.';
  if (!/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(p) || !/\d/.test(p)) return 'La contraseña tiene que tener letras y números.';
  const user = norm(email).split('@')[0];
  if (user && p.toLowerCase().includes(user)) return 'La contraseña no puede contener tu correo.';
  if (/^(.)\1+$/.test(p) || /^(0123456789|1234567890|abcdefghij|qwertyuiop)/i.test(p)) return 'La contraseña es muy fácil de adivinar.';
  return null;
}

export async function signOutUser() {
  await signOut(fbAuth());
  if (native) {
    try { const { FirebaseAuthentication } = await nativeAuthModule(); await FirebaseAuthentication.signOut(); } catch { /* nada */ }
  }
}

// null = no hace falta avisar (la persona cerró la ventana de Google).
export function authErrorMessage(e) {
  const code = e?.code || '';
  const msg = String(e?.message || '');
  if (e?.google && !code.startsWith('auth/')) {
    if (/cancel/i.test(msg) || /12501/.test(msg)) return null;
    return `No se pudo iniciar sesión con Google: ${msg || 'error desconocido'}`;
  }
  if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request' || code === 'auth/user-cancelled') return null;
  if (code === 'auth/no-id-token') return 'Google no devolvió los datos de la cuenta. Probá de nuevo.';
  if (code === 'auth/popup-blocked') return 'El navegador bloqueó la ventana de Google. Permití ventanas emergentes para este sitio y probá de nuevo.';
  if (code === 'auth/unauthorized-domain') return 'Este dominio no está autorizado en Firebase (Authentication → Dominios autorizados).';
  if (code === 'auth/account-exists-with-different-credential') return 'Ese correo ya tiene una cuenta con contraseña: entrá con el correo y la contraseña.';
  if (code === 'auth/web-storage-unsupported') return 'Este navegador no deja guardar la sesión (¿modo incógnito o cookies de terceros bloqueadas?). Probá en una ventana normal o con correo y contraseña.';
  if (['auth/invalid-credential', 'auth/wrong-password', 'auth/user-not-found', 'auth/invalid-login-credentials'].includes(code)) {
    return 'Correo o contraseña incorrectos. Si en ANote... entrás con Google, usá «Continuar con Google».';
  }
  if (code === 'auth/network-request-failed') return 'Sin conexión: probá de nuevo cuando tengas internet.';
  if (code === 'auth/invalid-email') return 'El correo no es válido.';
  if (code === 'auth/missing-password') return 'Falta la contraseña.';
  if (code === 'auth/email-already-in-use') return 'Ya hay una cuenta con ese correo (puede ser la de ANote...): usá «Entrar» o «Olvidé mi contraseña».';
  if (code === 'auth/weak-password') return 'La contraseña es muy débil.';
  if (code === 'auth/too-many-requests') return 'Demasiados intentos. Esperá unos minutos y probá de nuevo.';
  if (code === 'auth/user-disabled') return 'Esta cuenta está inhabilitada.';
  if (code === 'auth/requires-recent-login') return 'Por seguridad, cerrá sesión, volvé a entrar y repetí el cambio.';
  if (code === 'auth/operation-not-allowed') return 'Ese modo de inicio de sesión no está habilitado en Firebase.';
  return `No se pudo completar: ${e?.message || code || 'error desconocido'}`;
}

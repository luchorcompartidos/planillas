// Reemplaza @capacitor-firebase/authentication en la prueba (v0.0.20). Con `window.__capsim = { nativo: true, ... }`:
// google = correo de la cuenta que se elige en el selector nativo; sinCredMan = el método nuevo (Credential Manager)
// falla con "No credentials available" (se prueba el clásico); cancela = la persona cancela. Llamadas en __capsim.llamadas.
const sim = () => globalThis.__capsim || {};
export const FirebaseAuthentication = {
  async signInWithGoogle(opts = {}) {
    const s = sim();
    (s.llamadas = s.llamadas || []).push(opts.useCredentialManager);
    await new Promise((r) => setTimeout(r, 40));
    if (s.cancela) throw new Error('The user canceled the sign-in flow.');
    if (opts.useCredentialManager && s.sinCredMan) throw new Error('No credentials available');
    // v0.0.32 (hojas de Google): con scopes, también el token de acceso (y se anotan en __capsim.scopes)
    if (opts.scopes) (s.scopes = s.scopes || []).push(opts.scopes.join(' '));
    return { user: null, credential: { idToken: s.google, providerId: 'google.com', accessToken: opts.scopes ? (s.accessToken || 'tok-nativo') : undefined } };
  },
  async signOut() { const s = sim(); s.salidas = (s.salidas || 0) + 1; },
};

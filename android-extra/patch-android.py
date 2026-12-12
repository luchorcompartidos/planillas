"""Ajusta el proyecto Android generado por Capacitor (se ejecuta en GitHub Actions).
- Ícono propio
- Atrapador de cierres (PlanillasApp + CierreActivity), copiado de ANote...
- Android 5.0: arreglo de @capacitor/status-bar (getRootWindowInsets es de Android 6)
- MainActivity propia que registra el plugin Portapapeles (copiar y pegar celdas, v0.0.8), como en ANote...
- App Links (v0.0.13): los links https://luchorcompartidos.github.io/planillas/... abren el APK
- Actualizaciones dentro de la app (v0.3.0, plugin Actualizador como en ANote...): permisos y caché en el FileProvider
Referencia: android-extra/patch-android.py del repo luchorcompartidos/notas y
plantilla/APK-DISPOSITIVOS-VIEJOS.md (sección 8) del repo luchorcompartidos/home.
"""
import os, glob, re, shutil

BASE = os.path.dirname(os.path.abspath(__file__))
APP = 'android/app/src/main'
PKG_DIR = f'{APP}/java/io/github/luchorcompartidos/planillas'

# 1. Recursos (ícono). Se borran los foreground PNG de Capacitor: el ícono adaptativo usa un vector propio.
for path in glob.glob(f'{APP}/res/mipmap-*/ic_launcher_foreground.png'):
    os.remove(path)
shutil.copytree(f'{BASE}/res', f'{APP}/res', dirs_exist_ok=True)

# 2. Código Java (incluye MainActivity.java: reemplaza la que genera Capacitor)
os.makedirs(PKG_DIR, exist_ok=True)
for name in os.listdir(f'{BASE}/java'):
    shutil.copy(f'{BASE}/java/{name}', f'{PKG_DIR}/{name}')

# 3. Manifest: atrapador de cierres. Muestra el error en vez de "Se ha detenido la aplicación".
m_path = f'{APP}/AndroidManifest.xml'
m = open(m_path, encoding='utf-8').read()
if '.PlanillasApp' not in m:
    assert 'android:name=' not in m.split('<application', 1)[1].split('>', 1)[0], 'El <application> ya tiene android:name'
    m = m.replace('<application', '<application\n        android:name=".PlanillasApp"', 1)
cierre = '''
        <activity android:name=".CierreActivity" android:process=":cierre" android:exported="false"
            android:excludeFromRecents="true" android:theme="@android:style/Theme.Material.Light" />
'''
if 'CierreActivity' not in m:
    m = m.replace('</application>', cierre + '    </application>', 1)
# App Links (v0.0.13), como en ANote...: el link de una planilla abre el APK. Verificación en
# .well-known/assetlinks.json del repo luchorcompartidos.github.io (paquete + SHA-256 de la firma, la misma de ANote...).
# Android 5 no verifica App Links: muestra «Abrir con…» (normal). La app recibe el link con appUrlOpen de @capacitor/app.
links = '''
            <!-- App Links: los links de planillas abren la app -->
            <intent-filter android:autoVerify="true">
                <action android:name="android.intent.action.VIEW" />
                <category android:name="android.intent.category.DEFAULT" />
                <category android:name="android.intent.category.BROWSABLE" />
                <data android:scheme="https" />
                <data android:scheme="http" />
                <data android:host="luchorcompartidos.github.io" />
                <data android:pathPrefix="/planillas" />
            </intent-filter>'''
if 'android:pathPrefix="/planillas"' not in m:
    m, n = re.subn(r'(<category android:name="android.intent.category.LAUNCHER"\s*/>\s*</intent-filter>)', lambda x: x.group(1) + links, m, count=1)
    assert n == 1, 'No se encontró el intent-filter del lanzador para agregar los App Links'
# Actualizaciones dentro de la app (v0.3.0, plugin propio Actualizador, copiado de ANote... v0.7.5): abrir el
# instalador de Android con el .apk bajado (Android 8+ lo exige; antes no existe y no molesta) y saber si la
# conexión es de datos móviles (la descarga automática es solo con Wi-Fi).
if 'REQUEST_INSTALL_PACKAGES' not in m:
    m = m.replace('<application', '<uses-permission android:name="android.permission.REQUEST_INSTALL_PACKAGES" />\n\n    <application', 1)
if 'ACCESS_NETWORK_STATE' not in m:
    m = m.replace('<application', '<uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />\n\n    <application', 1)
assert 'REQUEST_INSTALL_PACKAGES' in m and 'ACCESS_NETWORK_STATE' in m, 'No se pudieron agregar los permisos de las actualizaciones'
assert 'FileProvider' in m, 'El manifest ya no trae el FileProvider de Capacitor (lo usan las actualizaciones)'
open(m_path, 'w', encoding='utf-8').write(m)

# El instalador de Android 7+ recibe el .apk como content:// del FileProvider de Capacitor: tiene que incluir la caché.
# (Android 5 y 6 usan file:// de la caché externa: ver ActualizadorPlugin y APK-DISPOSITIVOS-VIEJOS.md, sección 8.)
fp_path = f'{APP}/res/xml/file_paths.xml'
fp = open(fp_path, encoding='utf-8').read() if os.path.exists(fp_path) else '<?xml version="1.0" encoding="utf-8"?>\n<paths xmlns:android="http://schemas.android.com/apk/res/android">\n</paths>\n'
if '<cache-path' not in fp:
    fp = fp.replace('</paths>', '    <cache-path name="planillas_cache" path="." />\n</paths>', 1)
    os.makedirs(os.path.dirname(fp_path), exist_ok=True)
    open(fp_path, 'w', encoding='utf-8').write(fp)
assert '<cache-path' in fp, 'No se pudo agregar la caché al FileProvider'

# 4. Android 5.0 (API 21): @capacitor/status-bar 7 llama a View.getRootWindowInsets() (API 23) sin control
# al arrancar y la app se cierra con NoSuchMethodError (caso ANote... v0.2.5-v0.2.6). Se protege con SDK_INT
# y en Android 5 se toma el alto de la barra del recurso "status_bar_height". Android 6+ queda igual.
SB = 'node_modules/@capacitor/status-bar/android/src/main/java/com/capacitorjs/plugins/statusbar/StatusBar.java'
sb = open(SB, encoding='utf-8').read()
viejo = 'WindowInsets insets = activity.getWindow().getDecorView().getRootWindowInsets();'
nuevo = '''if (Build.VERSION.SDK_INT < 23) { // Planillas: Android 5 no tiene getRootWindowInsets()
            int resId = activity.getResources().getIdentifier("status_bar_height", "dimen", "android");
            return resId > 0 ? (int) (activity.getResources().getDimensionPixelSize(resId) / metrics.density) : 0;
        }
        ''' + viejo
if 'Planillas: Android 5' not in sb:
    assert sb.count(viejo) == 1, 'StatusBar.java cambió: revisar el arreglo de getRootWindowInsets para Android 5'
    sb = sb.replace(viejo, nuevo, 1)
    open(SB, 'w', encoding='utf-8').write(sb)
assert 'Planillas: Android 5' in sb

assert '.PlanillasApp' in m and 'CierreActivity' in m, 'No se pudo agregar el atrapador de cierres al manifest'
assert 'android:pathPrefix="/planillas"' in m and 'android:autoVerify="true"' in m, 'Faltan los App Links en el manifest'
ma = open(f'{PKG_DIR}/MainActivity.java', encoding='utf-8').read()
assert 'registerPlugin(PortapapelesPlugin.class)' in ma, 'MainActivity sin el plugin Portapapeles'
assert 'registerPlugin(ActualizadorPlugin.class)' in ma, 'MainActivity sin el plugin Actualizador'
print('Proyecto Android ajustado: ícono, atrapador de cierres, portapapeles, App Links, actualizaciones y status-bar para Android 5')

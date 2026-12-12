package io.github.luchorcompartidos.planillas;

import android.os.Bundle;
import com.getcapacitor.BridgeActivity;

// Reemplaza la MainActivity que genera Capacitor (patch-android.py copia esta carpeta encima), como en ANote...
public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        // Plugin propio: leer y escribir el portapapeles del sistema (copiar y pegar celdas)
        registerPlugin(PortapapelesPlugin.class);
        // Plugin propio: bajar la versión nueva dentro de la app y abrir el instalador (v0.3.0, como ANote...)
        registerPlugin(ActualizadorPlugin.class);
        super.onCreate(savedInstanceState);
    }
}

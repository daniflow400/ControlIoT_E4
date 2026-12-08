# ControlIoT — Dispensador Inteligente
Dashboard administrativo React conectado al mismo Firebase Realtime Database que el ESP32 y la aplicación Android. No requiere cambios en los sketches ni en las reglas ya probadas.

## 1. Instalación en Kali Linux / VS Code
Usa Node.js 22 o 24 LTS y npm. Extrae el ZIP en una carpeta nueva, abre la carpeta `controliot` en VS Code y, en la terminal:

```bash
npm ci
cp .env.example .env.local
```

## 2. Configuración Firebase
Abre https://console.firebase.google.com/ y selecciona **dispensador-inteligente-fcc28**.
En Configuración del proyecto > General > Tus apps, abre la aplicación **Web** (icono </>). Si no existe, registra una nueva con nombre ControlIoT; no hace falta habilitar Hosting.
Copia los valores del objeto firebaseConfig de ESA app en `.env.local`:

- REACT_APP_FIREBASE_API_KEY = apiKey
- REACT_APP_FIREBASE_APP_ID = appId (debe ser el de web, no Android)
- REACT_APP_FIREBASE_AUTH_DOMAIN = authDomain
- REACT_APP_FIREBASE_MESSAGING_SENDER_ID = messagingSenderId (opcional para este dashboard)

El ID del proyecto y URL de Realtime Database ya están configurados en src/firebase.js. No agregues contraseñas ni claves privadas de cuenta de servicio. La configuración web del SDK identifica el proyecto; los permisos dependen de Firebase Authentication y las reglas de RTDB. Si editas el .env.local, reinicia npm start.

```bash
npm start
```

Abre http://localhost:3000. Inicia sesión con el correo y contraseña del administrador que ya creaste. En `usuarios/UID_REAL_DEL_ADMIN`, confirma que activo es booleano true y rol es exactamente admin. Los otros perfiles conservan usuario y dispositivo.

## 3. Funcionalidades
- Vista general: estado del equipo, distancia, presencia del vaso, mezcla, fase, bombas, usuarios habilitados y última orden registrada.
- Control remoto: selecciona una de las tres mezclas, solicita preparación o cancelación. Solo se habilita cuando el estado real lo permite, con enlace reciente y canal libre. Preparar requiere vaso detectado; SELECT no.
- Usuarios: permite habilitar/restringir perfiles de rol usuario. No permite deshabilitar la cuenta del administrador ni la ESP32 desde la interfaz.
- Añadir acceso: crea primero la cuenta en Authentication desde la consola de Firebase; copia el UID literal y crea el perfil aquí. No crea contraseñas ni enumera cuentas de Authentication. No modifica perfiles existentes.
- Disponibilidad remota: modifica únicamente dispensador/estado/activo. No corta alimentación, no detiene la preparación en curso ni restringe el joystick local. STOP es una solicitud independiente.
- No guarda un historial completo: el nodo control solo contiene la última solicitud y su confirmación.
- No mide volumen ni nivel de los recipientes; 100 ml es el objetivo de calibración. Tampoco detecta si la app Android está abierta: muestra perfiles, solicitudes y telemetría compartida.

## 4. Pruebas con el dispensador
Antes de activar bombas, utiliza agua, coloca un recipiente y supervisa el equipo; conoce el método de cancelación física.

1. Inicia sesión con admin. Verifica el estado en tiempo real y las cuatro bombas apagadas cuando corresponda.
2. Acerca/retira el vaso (rango 2–12 cm) y observa el sensor.
3. Cambia la selección desde el joystick, y luego Android. El dashboard debe reflejar ambos.
4. En Control remoto elige una mezcla y pulsa Seleccionar en LCD. Confirma ACEPTADO y verifica el LCD.
5. Sin vaso, Preparar debe estar deshabilitado. Con vaso, prueba preparación y observa las fases y bombas.
6. Prueba STOP durante un ciclo, con canal de órdenes libre, y confirma que se apagan las bombas. Si pierdes la red o el canal está ocupado, cancela físicamente.
7. Desde Usuarios, restringe el perfil Android; comprueba que Android ya no puede operar, después vuelve a habilitarlo.
8. Prueba añadir un perfil de una cuenta de Authentication ya creada. Verifica UID y acceso Android.
9. Restringe control remoto; verifica que no hay nuevas órdenes SELECT/START. Reactívalo para dejar el sistema operativo.
10. Apaga o desconecta el ESP32 de Internet; pasado el umbral de frescura (8 s), el dashboard debe mostrar datos no vigentes y bloquear nuevas órdenes; el sistema local mantiene sus propias protecciones. Reconecta y comprueba que vuelve la telemetría.
11. Cierra sesión e intenta entrar con usuario normal: el panel debe rechazarlo. Después entra con admin.

Un resultado ACEPTADO confirma que la orden fue admitida, no que la bebida terminó ni que se sirvieron exactamente 100 ml.

## 5. Validaciones locales
```bash
npm test -- --watchAll=false --runInBand
npm run build
```

Las pruebas unitarias cubren conexión y antigüedad de telemetría, presencia del vaso, canal ocupado, STOP, UID y formato de comandos. La prueba real con Firebase y las placas requiere tu equipo y cuenta. En ningún caso se relajan reglas ni se usa Firebase Admin SDK en el navegador.

### Referencias
- https://firebase.google.com/docs/web/setup
- https://firebase.google.com/docs/auth/web/start
- https://firebase.google.com/docs/database/web/start

## 6. Entrega E4 — Centro de alertas BlendIoT
- Indicadores visuales por gravedad: rojo (crítica), ámbar (advertencia) y verde (confirmación).
- Avisos por Firebase desconectado, telemetría caducada, sensor inválido, vaso ausente o retirado durante la preparación, control remoto restringido, cancelación y fin de servicio.
- Confirmación de órdenes por ID coincidente (no confunde un ACK con la preparación terminada) y advertencia si una orden permanece pendiente al menos 60 s.
- Sonidos de dos tonos para avisos y confirmaciones, tres para alertas críticas. Pulsa **Activar sonido** una vez; escucharás la prueba. El navegador necesita interacción del usuario. El sonido depende del volumen, permisos y estado del navegador; no es una alarma garantizada en segundo plano. No reemplaza las protecciones físicas.
- Registro de hasta 20 eventos de la sesión, sin escritura a Firebase. Se reinicia al cerrar sesión o recargar.
- En la vista general, el centro de alertas es visible sin cambiar de pantalla. También aparece en Control remoto y Usuarios.

### Actualizar el dashboard ya instalado
Conserva tu .env.local de la versión anterior y tu proyecto Git. Copia los archivos de esta versión a tu proyecto (excepto node_modules, build, .git y tu .env.local). Si ya tienes firebase.json y .firebaserc, conserva sus ajustes actuales y verifica que el directorio de Hosting sea build y el proyecto sea dispensador-inteligente-fcc28. Las reglas RTDB y firmware no cambian.
```bash
npm ci
npm test -- --watchAll=false --runInBand
npm start
```
Prueba con agua, vaso colocado y supervisión física. Nunca fuerces datos falsos en la base de producción para evidencias.

### Evidencias del profesor
1. Pantalla general conectada: distancia, vaso, bombas y fases.
2. Retira el vaso mientras el equipo está en el menú: aviso ámbar, sin iniciar bombas.
3. Activa sonido y acerca/retira el vaso: verifica el aviso y el registro.
4. Con el equipo en reposo, desconecta ESP32 de Internet; espera unos segundos: alerta roja (telemetría no vigente). Reconecta y observa la recuperación.
5. En una prueba supervisada, elige una mezcla y solicita SELECT: confirma el aviso verde ACEPTADO en el centro.
6. Con vaso y agua, realiza una preparación y captura la confirmación de fin del ciclo. El botón STOP debe mantener el mismo comportamiento.

### Despliegue en Firebase Hosting existente
Con el .env.local real de tu aplicación web, ejecuta:
```bash
npm run build
firebase deploy --only hosting --project dispensador-inteligente-fcc28
```
El sitio esperado es https://dispensador-inteligente-fcc28.web.app. No se despliegan reglas ni funciones. El acceso admin sigue siendo obligatorio; entrega capturas reales para que el profesor pueda evaluar sin compartir contraseña de administrador.

### Publicación del código fuente E4
Usa el repositorio de BlendIoT y la rama control-iot (o un repositorio propio del dashboard). No publiques .env.local, contraseñas, tokens, service accounts, node_modules ni build. Incluye src, public, package.json, package-lock.json, firebase.json, .firebaserc, .env.example y README.md. Si el repositorio ya existe, no sobrescribas la rama android-studio. Entrega la URL de la rama control-iot junto con capturas y el enlace web. Si es privado, el profesor necesita autorización para leerlo.

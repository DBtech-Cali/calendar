# Cronograma institucional · Centro de Capacitación Don Bosco

Aplicación web sencilla para que cada área del Centro de Capacitación Don Bosco (CCDB) cargue sus actividades en un solo lugar y todo el personal las vea en un calendario.

- **Calendario** (`index.html`): vista de mes y de semana, filtros por área y navegación libre hacia meses pasados y futuros.
- **Pantalla de la semana** (`widget.html`): para dejarla abierta en un computador o proyectarla.
- **Ver** no pide clave. **Agregar, editar y eliminar** piden una única contraseña compartida por los líderes de proceso.

Está hecha con HTML, CSS y JavaScript sin frameworks ni compilación. Se publica gratis en GitHub Pages y guarda los datos en Firebase (plan gratuito).

---

## 1. Probarla ya (modo demostración)

Mientras no se configure Firebase, la aplicación funciona en **modo demostración**:

1. Descarga el repositorio y abre `index.html` con doble clic. No se necesita servidor.
2. Verás un aviso azul con la leyenda «Modo demostración». Las actividades que aparecen son **ejemplos inventados**.
3. Para agregar o editar, usa la contraseña **`demo`**.
4. Los cambios se guardan solo en ese navegador. El botón «Restablecer ejemplos» vuelve a los datos iniciales.

---

## 2. Poner la aplicación en funcionamiento con Firebase

Se hace una sola vez. Toma unos 20 minutos.

### 2.1 Crear el proyecto

1. Entra a <https://console.firebase.google.com> con una cuenta de Google de la institución.
2. **Crear un proyecto** → nómbralo, por ejemplo, `cronograma-ccdb`. Google Analytics no es necesario.
3. En la página del proyecto, pulsa el ícono **Web** (`</>`) para **agregar una app web**. Ponle un nombre (por ejemplo, «Cronograma») y **no** marques Firebase Hosting.
4. Firebase muestra un bloque `firebaseConfig = { apiKey: …, authDomain: …, … }`. **Cópialo**: lo usarás en el paso 2.4.

### 2.2 Crear la cuenta única de edición

1. En el menú lateral: **Compilación → Authentication → Comenzar**.
2. En **Método de acceso**, habilita **Correo electrónico/contraseña** (solo la primera opción) y guarda.
3. En **Usuarios → Agregar usuario**:
   - **Correo:** usa un correo **real de la institución** (por ejemplo, el del área de sistemas). Nadie lo escribe al ingresar; solo queda en la configuración.
   - **Contraseña:** la clave que compartirás con los líderes de proceso. Mínimo 6 caracteres; mejor 12 o más, con letras y números.
4. En **Authentication → Configuración → Dominios autorizados**, agrega el dominio donde quedará publicada la aplicación (ver el paso 3), por ejemplo `dbtech-cali.github.io`.

### 2.2 b) Crear la cuenta de administrador

Para manejar las fechas especiales (conmemoraciones y festivos adicionales):

1. En **Authentication → Usuarios → Agregar usuario**, crea un segundo usuario con **otro correo** y **otra contraseña**, que solo conozca el administrador. Te recomiendo un correo con el **dominio de la institución**, aunque ese buzón no exista: así nadie ajeno puede recibir correos de restablecimiento de contraseña.
2. Escribe ese correo en `correoAdmin` de `js/config.js` y en la función `esAdmin()` de `firestore.rules`, y vuelve a publicar las reglas (paso 2.3).

### 2.3 Crear la base de datos y publicar las reglas

1. **Compilación → Firestore Database → Crear base de datos**.
2. Elige una ubicación cercana (por ejemplo, `southamerica-east1` o `nam5`). Luego no se puede cambiar.
3. Empieza en **modo de producción**.
4. Abre la pestaña **Reglas**, borra lo que haya y pega el contenido del archivo [`firestore.rules`](firestore.rules).
5. En las reglas, cambia `CORREO_DE_EDICION@ejemplo.org` por el **mismo correo** del paso 2.2.
6. Pulsa **Publicar**.

Las reglas permiten que cualquiera **lea** las actividades, pero solo la cuenta de edición puede **escribirlas**. Además revisan que cada actividad tenga solo los campos permitidos: nombre de máximo 140 caracteres, fechas válidas, fecha final igual o posterior a la inicial, hora válida o vacía y un área existente.

### 2.4 Pegar la configuración

Abre [`js/config.js`](js/config.js) y completa dos datos:

```js
firebase: {
  apiKey: '…',
  authDomain: 'cronograma-ccdb.firebaseapp.com',
  projectId: 'cronograma-ccdb',
  storageBucket: '…',
  messagingSenderId: '…',
  appId: '…'
},

correoEdicion: 'el-correo-del-paso-2.2@…',
```

Guarda el archivo y súbelo al repositorio. Desde ese momento desaparece el aviso de demostración y la aplicación usa los datos reales.

> La configuración de Firebase (`apiKey`, etc.) **no es secreta**: identifica el proyecto, pero no da permisos. La protección está en las reglas y en la contraseña.

---

## 3. Publicar en GitHub Pages

1. En GitHub, abre el repositorio → **Settings → Pages**.
2. En **Build and deployment**, elige **Deploy from a branch**, la rama `main` y la carpeta `/ (root)`. Guarda.
3. En uno o dos minutos la aplicación queda en una dirección como `https://dbtech-cali.github.io/calendar/`.
4. Agrega ese dominio en Firebase (paso 2.2, punto 4).

> En una organización con plan gratuito, GitHub Pages solo publica repositorios **públicos**. El código no contiene contraseñas, así que puede ser público sin problema.

Enlaces útiles para compartir:

| Qué | Dirección |
| --- | --- |
| Calendario | `…/calendar/` |
| Pantalla de la semana | `…/calendar/widget.html` |
| Semana de lunes a viernes | `…/calendar/widget.html?dias=5` |
| Próximos 7 días | `…/calendar/widget.html?modo=proximos` |
| Solo algunas áreas | `…/calendar/widget.html?area=sst,pastoral` |
| Tema oscuro (proyector) | `…/calendar/widget.html?tema=oscuro` |

Los parámetros se pueden combinar: `widget.html?modo=proximos&dias=5&tema=oscuro`.

---

## 4. Instalar la pantalla de la semana en Windows (Edge)

1. Abre `…/calendar/widget.html` en **Microsoft Edge**, con los parámetros que quieras.
2. Menú **⋯ → Aplicaciones → Instalar este sitio como aplicación**.
3. Ponle un nombre (por ejemplo, «Semana CCDB») y acepta.
4. Queda como una ventana propia, con ícono en el menú Inicio y en la barra de tareas. Para que abra al encender el equipo, en `edge://apps` marca **Iniciar automáticamente al iniciar sesión** en la aplicación.

La pantalla se actualiza sola cuando alguien agrega o cambia una actividad, y pasa al día siguiente a la medianoche. No envía recordatorios ni notificaciones.

---

## 5. Tareas frecuentes

### Cambiar la contraseña

1. En Firebase: **Authentication → Usuarios**.
2. En la fila de la cuenta de edición: **⋮ → Borrar cuenta**.
3. **Agregar usuario** con el **mismo correo** y la nueva contraseña.
4. Avisa la nueva contraseña a los líderes de proceso. Quien tenga la sesión abierta deberá ingresar de nuevo cuando la sesión venza o al pulsar «Salir».

Las actividades no se pierden, porque no dependen del usuario.

### Cambiar el nombre o el color de un área

Todo está en [`js/config.js`](js/config.js), en la lista `areas`:

```js
{ id: 'sst', nombre: 'SST', color: '#ff7110' },
```

- **nombre**: se puede cambiar libremente.
- **color**: debe ser uno de la paleta del manual (están en [`css/tokens.css`](css/tokens.css)).
- **id**: **no** lo cambies si el área ya tiene actividades guardadas.
- **corto** (opcional): nombre abreviado para espacios pequeños, por ejemplo `corto: 'G. Humana'`.

### Agregar o quitar un área

1. Agrégala o quítala en `areas` de `js/config.js`.
2. Actualiza también la lista de la función `areasValidas()` en `firestore.rules` y vuelve a publicar las reglas en Firebase (paso 2.3).

### Cambiar el logo

Las rutas están en `logo` dentro de `js/config.js`. Usa solo archivos oficiales de `assets/logos/`.

---

## 6. Fondo de escritorio automático

Cada computador tiene como fondo de escritorio el wallpaper institucional del mes con las actividades de los **próximos 7 días (sin domingo)**:

```
┌────────────┬──────────────────────────┬───────────────────┐
│  Íconos    │   Arte del mes           │  Próximos días    │
│  (libre)   │   (assets/fondos)        │  (de Firebase)    │
└────────────┴──────────────────────────┴───────────────────┘
```

### Cómo funciona

1. **GitHub arma las imágenes con un día de anticipación.** El proceso `.github/workflows/publicar.yml`:
   - abre `fondo.html` con un navegador invisible;
   - genera los fondos de **hoy, mañana y pasado mañana**, en 1920 × 1080 y en 1366 × 768;
   - los publica en `https://dbtech-cali.github.io/calendar/fondos/` con la fecha en el nombre, por ejemplo `2026-11-25-1920x1080.jpg`.

   **Cuándo corre:**
   - cuatro veces al día (8:23 a. m., 1:23 p. m., 5:23 p. m. y 9:23 p. m. de Colombia);
   - cada vez que se sube un cambio, por ejemplo un wallpaper nuevo.

   GitHub suele ejecutar los procesos programados con horas de retraso (se han visto 8 a 11 horas), pero como la imagen de cada día se genera desde el día anterior, igual está lista en la mañana. Cada ejecución refresca las imágenes con las actividades más recientes.

   Si no puede leer las actividades, **no publica nada** y GitHub envía un correo de aviso; los equipos se quedan con el último fondo bueno. Si la publicación falla por un error de GitHub, la reintenta una vez.
2. **Cada computador** revisa al iniciar sesión y cada hora entre las 7:00 a. m. y las 6:00 p. m.:
   - si ya tiene el fondo del día, no hace nada (ni siquiera usa internet);
   - si no, descarga **la imagen de su fecha** (unos 200 KB) y la pone de fondo;
   - si la imagen de su fecha aún no existe, pone la más reciente publicada y reintenta en la siguiente hora;
   - si no hay internet, deja el último fondo y reintenta en la siguiente hora.
3. **Actualizar a mano:** el acceso directo **"Actualizar fondo del cronograma"**, en el escritorio y en el menú Inicio, descarga de nuevo la imagen del día y muestra un mensaje con el resultado. Sirve si se cargaron actividades durante el día. Esas actividades aparecen después de la siguiente ejecución en GitHub, o de inmediato si se ejecuta a mano (ver "Generar el fondo a mano").

### Instalar en un computador (5 minutos, sin permisos de administrador)

1. Descarga el instalador: `https://dbtech-cali.github.io/calendar/instalador/fondo-ccdb.zip`.
2. Descomprímelo y haz doble clic en **`instalar.cmd`**. Si aparece "Windows protegió su PC": **Más información → Ejecutar de todas formas**.
3. Espera el mensaje "Listo". El fondo cambia de inmediato y aparece el acceso directo "Actualizar fondo del cronograma".

Para **actualizar una instalación anterior**, basta con ejecutar de nuevo `instalar.cmd` con el ZIP nuevo: reemplaza los archivos y conserva el fondo original de la persona.

Se instala **por usuario de Windows**: si un equipo lo usan varias personas con usuarios distintos, hay que instalarlo en cada usuario. Para quitarlo, usa **`desinstalar.cmd`**, que restaura el fondo anterior. Si algo falla, el detalle queda en `%LOCALAPPDATA%\CronogramaCCDB\registro.txt`.

### Seguridad del fondo automático

- **Nada de lo que se descarga se ejecuta.** Cada equipo solo descarga:
  - una fecha (`actual.json`, de máximo 4 KB, solo si falta la imagen del día);
  - una imagen, que debe ser un **JPG real de máximo 3 MB**. Si no cumple, se descarta y se conserva el fondo anterior.
- **Los scripts no se actualizan solos.** Cada equipo usa la copia que se instaló; un cambio en el repositorio no llega a los equipos ya instalados.
- **Sin permisos de administrador.** La tarea corre con los permisos limitados del usuario.
- **Herramientas fijadas.** El proceso de GitHub usa versiones exactas, fijadas por su commit, para que una actualización maliciosa de terceros no entre sola.
- **El único momento sensible es la instalación.** Por eso conviene descargar el instalador **una sola vez**, verificar su huella y usar **esa misma copia** (por ejemplo, en una USB) para todos los equipos.

**Verificar la huella del instalador** (en Windows, en la carpeta donde está el ZIP):

```
certutil -hashfile fondo-ccdb.zip SHA256
```

El resultado debe coincidir con la huella publicada en `…/calendar/instalador/fondo-ccdb.zip.sha256.txt` y con la que quedó anotada al aprobar el instalador. Si un día la huella publicada cambia sin que nadie haya modificado el instalador, **no lo instales** y revisa quién cambió el repositorio.

**Cuidar las llaves:**
- verificación en dos pasos en todas las cuentas de GitHub con acceso al repositorio;
- revisar en **Settings → Collaborators** que solo estén las personas necesarias;
- cambiar la contraseña de edición del calendario si alguien sale de la institución.

### Wallpapers mensuales

Van en `assets/fondos/` con el nombre del mes, en JPG o PNG:

```
assets/fondos/2026-11.png
assets/fondos/2026-12.png
assets/fondos/2027-01.jpg
assets/fondos/predeterminado.jpg   ← se usa si falta el de algún mes (opcional)
```

Para subir uno nuevo: en GitHub entra a la carpeta `assets/fondos` → **Add file → Upload files**, con el nombre `AAAA-MM`. Al subirlo, la imagen se regenera sola en pocos minutos.

Reglas de diseño para el arte:
- 1920 × 1080 px, fondo negro.
- El arte debe quedar entre los 560 y los 1370 px de ancho, porque a la derecha va la franja de actividades.
- Dejar libres unos 50 px abajo para la barra de tareas.

### Generar el fondo a mano

En GitHub: pestaña **Actions → "Publicar sitio y fondo" → Run workflow**. Tarda unos 2 minutos. Sirve, por ejemplo, si se cargaron actividades y no se quiere esperar a la siguiente ejecución programada. Después, en cada equipo, el acceso directo "Actualizar fondo del cronograma" trae la imagen nueva.

**Importante:** en repositorios públicos, GitHub pausa los procesos programados si el repositorio pasa **60 días sin cambios**. Subir el wallpaper de cada mes ya cuenta como cambio. Si alguna vez se pausa, en la pestaña Actions aparece un botón para reactivarlo.

Para ver cómo queda el fondo en el navegador: `fondo.html?demo=1` (datos de ejemplo) o `fondo.html?fecha=2026-12-02` (simula otro día).

## 7. Cómo funciona

### Actividades

Cada actividad tiene:

| Campo | Obligatorio | Notas |
| --- | --- | --- |
| Área | Sí | Una de las 12 áreas. |
| Otras áreas | No | Para **actividades conjuntas**: hasta 2 áreas organizadoras más (3 en total). |
| Fecha | Sí | Fecha de inicio. |
| Actividad | Sí | Máximo 140 caracteres. |
| Varios días | No | Al marcarla, se pide la fecha final. Máximo 60 días de duración (se cambia en `maxDiasDuracion`). |
| Hora | No | Solo hora de inicio. Si no se indica, no se muestra ninguna hora. |

- **Agregar varias de una vez:** se elige el área una sola vez y se escribe una actividad por fila (fecha, nombre, "Varios días", hora). Al pulsar **Enter** en una fila se pasa a la siguiente. Las filas vacías se ignoran.
- Una actividad de varios días aparece en cada día que abarca.
- En el calendario cada actividad muestra primero el **área** (color y nombre) y enseguida el **nombre**; debajo, la hora si la tiene. Las celdas del mes crecen para mostrar **todas** las actividades del día.
- **Actividades conjuntas:** en el formulario, "¿Actividad conjunta? Agregar otras áreas organizadoras". La actividad muestra todas sus áreas (por ejemplo, «G. HUMANA · PASTORAL · ADMINISTRACIÓN») y sigue visible mientras al menos una de sus áreas esté activa en los filtros.
- **Cruces de horario:** si una actividad con hora coincide con otra (de cualquier área o de otra fila del mismo formulario), aparece un aviso en esa fila. Para revisar cruces se asume que cada actividad dura 1 hora. El aviso **nunca impide guardar**: el botón cambia a «Guardar de todos modos».

### Fechas especiales (festivos y conmemoraciones)

Aparecen en la parte de arriba de cada día, sin pertenecer a ningún área: en el mes, la semana, la lista del día, el widget y el fondo de escritorio.

- **Festivos de Colombia:** se calculan solos cada año (Ley 51 de 1983), incluidos los que se trasladan al lunes y los de Semana Santa. No hay que cargarlos.
- **Conmemoraciones y otros festivos** (por ejemplo, "Día del contador" o "Día del santo patrono"): solo los puede agregar o quitar el **administrador**. Al ingresar con la contraseña de administrador aparece el botón **"Fechas especiales"**.

La contraseña de administrador también sirve para agregar y editar actividades. Las personas siempre escriben solo la contraseña: el sistema reconoce si es la de líderes o la de administrador.

### Estructura de archivos

```
index.html            calendario (mes y semana) y formularios
widget.html           pantalla de la semana
widget.webmanifest    datos para instalarla como aplicación
css/tokens.css        colores y tipografías del manual (única fuente de marca)
css/app.css           estilos del calendario
css/print.css         estilos de impresión
css/widget.css        estilos de la pantalla de la semana
js/config.js          configuración: Firebase, correo, áreas, logo
js/logic.js           lógica pura: fechas, cruces, validación, formatos
js/db.js              datos: modo demostración y Firebase
js/app.js             interfaz del calendario
js/widget.js          interfaz de la pantalla de la semana
tests/logic.test.js   pruebas automáticas de la lógica
firestore.rules       reglas de seguridad de Firestore
assets/logos/         logos oficiales del CCDB
assets/iconos/        ícono de la aplicación (logo vertical a 192 y 512 px)
assets/fonts/         tipografías autoalojadas y sus licencias
docs/identidad/       manual de identidad gráfica
```

### Datos en Firestore

Colección `actividades`. Cada documento tiene:
- `titulo` y `area` (el área principal);
- `areasExtra`, solo en las actividades conjuntas (lista de 1 o 2 áreas);
- `inicio` y `fin` (texto `AAAA-MM-DD`; si dura un día, `fin` = `inicio`);
- `horaInicio` (texto `HH:MM` o vacío);
- `actualizado` (hora del servidor).

Colección `fechasEspeciales`: `fecha` (`AAAA-MM-DD`), `titulo` (máximo 80 caracteres), `tipo` (`festivo` o `conmemoracion`) y `actualizado`. Los festivos de Colombia no se guardan; se calculan.

Las fechas se guardan como texto para evitar corrimientos por zona horaria. Cada pantalla consulta solo el periodo visible: desde 60 días antes, para incluir actividades largas que empezaron antes. Así el consumo queda dentro del plan gratuito.

### Imprimir

En la vista de mes, usa **Imprimir** del navegador (Ctrl + P). Se ocultan los botones y se imprime el mes en horizontal, con todas las actividades.

---

## 8. Para quien mantenga el código

- **Pruebas:** necesitas Node 18 o superior. En la carpeta del proyecto, ejecuta:

  ```bash
  node --test
  ```

  Cubren fechas, la matriz del mes, cruces, validaciones y el formulario por filas.
- **Al publicar cambios en el código:** en `index.html`, `widget.html` y `css/tokens.css` los archivos llevan `?v=` y un número al final (por ejemplo `js/app.js?v=2026111802`: fecha más un consecutivo). Cambia ese número en los tres archivos cada vez que modifiques CSS o JavaScript. Así el navegador descarga los archivos nuevos en lugar de mezclarlos con los viejos que tiene guardados, lo que haría que la aplicación no cargue. Si alguien sigue viendo la versión anterior, basta con recargar con **Ctrl + F5**.
- No hay dependencias ni paso de compilación. El SDK de Firebase (versión fijada en `versionFirebase` de `js/config.js`) se carga desde `gstatic.com` solo si hay configuración.
- Todos los textos están en español de Colombia.

---

## 9. Identidad gráfica

La interfaz sigue el **Manual de Identidad Salesianos COM** (GMM004 V:03.07.25, en `docs/identidad/`):

- **Colores:** solo los de las paletas principal, complementaria y de apoyo del manual, definidos en `css/tokens.css`. El rojo `#e10613` es el color principal de las acciones. Texto blanco solo sobre rojo, rojo oscuro o marrón; texto `#2d2d2d` sobre ámbar y tonos claros.
- **Tipografías:** **Cal Sans** Regular para títulos y **Urbanist** Medium para el texto, autoalojadas en `assets/fonts/`.
- **Logo:** archivos oficiales de `assets/logos/`, sin deformar, recolorear ni añadir efectos. Se usa la versión a color sobre fondos claros y la blanca sobre el fondo oscuro. Respeta el tamaño mínimo (95 px de ancho en horizontal) y el área de protección (19 px alrededor).

### Licencias de las tipografías

- **Cal Sans**: Copyright 2021 The Cal Sans Project Authors (<https://github.com/calcom/font>). Licencia SIL Open Font License 1.1, ver [`assets/fonts/OFL-CalSans.txt`](assets/fonts/OFL-CalSans.txt).
- **Urbanist**: Copyright 2021 The Urbanist Project Authors (<https://github.com/coreyhu/Urbanist>). Licencia SIL Open Font License 1.1, ver [`assets/fonts/OFL-Urbanist.txt`](assets/fonts/OFL-Urbanist.txt).

La licencia OFL permite usar, incrustar y redistribuir las fuentes, incluso con fines comerciales, siempre que se conserve el aviso de licencia y no se vendan las fuentes por sí solas. Los archivos `woff2` son el subconjunto latino (incluye tildes, ñ, ¿ y ¡) que publica Google Fonts.

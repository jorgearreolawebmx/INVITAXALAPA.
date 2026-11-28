# Invita Xalapa — Sitio público (GitHub Pages)

Página comercial de **Invita Xalapa · Invitaciones digitales** con catálogo dinámico.
El catálogo se alimenta automáticamente del panel administrativo (Google Apps Script + Google Sheets):
**no necesitas editar este código ni volver a publicar GitHub Pages para agregar, ocultar o cambiar invitaciones.**

## Contenido

```
index.html                 Página completa (inicio, invitaciones, quiénes somos, cómo funciona, precios*, contacto)
css/styles.css             Estilos (responsive, prioridad móvil)
js/config.js               ← ÚNICO archivo a editar: URL de Apps Script
js/main.js                 Menú, navegación, animaciones, WhatsApp, engrane del administrador
js/visor.js                Teléfono con marco, vista previa a pantalla completa y demo en vivo del inicio
js/catalogo.js             Catálogo dinámico (JSONP de solo lectura), filtros, búsqueda, teléfonos del inicio
assets/img/                Marco de teléfono (marco-telefono-*.png), logotipo oficial (original + versiones escaladas proporcionalmente), íconos, imagen para redes
assets/fonts/              Tipografías locales (Cormorant Garamond, Epilogue, Great Vibes, Nunito — licencia OFL)
robots.txt, .nojekyll
```
\* La sección de precios solo aparece cuando la activas desde el panel y hay paquetes visibles.

## Publicar en GitHub Pages

1. Crea un repositorio nuevo (por ejemplo `invita-xalapa`) en tu cuenta de GitHub.
2. Sube **el contenido** de esta carpeta (que `index.html` quede en la raíz del repositorio).
3. En el repositorio: **Settings → Pages → Build and deployment → Source: Deploy from a branch**,
   rama `main`, carpeta `/ (root)` → **Save**.
4. En uno o dos minutos tu sitio estará en `https://TU-USUARIO.github.io/invita-xalapa/`.

## Conectar con Apps Script (una sola vez)

1. Instala y publica primero el proyecto de Apps Script (ver su README).
2. Abre `js/config.js` y pega la URL de la aplicación web (termina en `/exec`):
   ```js
   APPS_SCRIPT_URL: 'https://script.google.com/macros/s/AKfycb.../exec',
   ```
3. Sube el cambio a GitHub. Desde ese momento:
   - el catálogo se carga desde Google Sheets (solo invitaciones **publicadas**);
   - aparece un pequeño **engrane** (⚙) al final de la página, que abre el inicio de sesión del panel. Solo ustedes saben que ese es el acceso.

Mientras `APPS_SCRIPT_URL` esté vacío, el sitio muestra como respaldo la invitación «Abril & Ricardo»
el engrane se ve igual, pero solo muestra un aviso hasta que la conectes.

## Cómo funciona el catálogo

- `catalogo.js` llama a `…/exec?action=catalogo&callback=…` (JSONP: evita las restricciones CORS de Apps Script).
  Es una consulta de **solo lectura**: no existe ninguna operación de escritura por esta vía.
- La respuesta incluye únicamente invitaciones publicadas, categorías con diseños publicados,
  WhatsApp/mensajes y precios visibles. Nunca devuelve registros ocultos, contraseñas ni tokens.
- Se guarda una copia en el navegador para que el catálogo aparezca al instante en visitas posteriores;
  enseguida se actualiza con los datos del servidor.
- Filtros por categoría (se pueden compartir: `?categoria=bodas#invitaciones`), búsqueda automática cuando hay 8 o más
  diseños y botón «Ver más diseños» (9 por página, configurable en `POR_PAGINA`).
- **Vista de teléfono**: «Ver invitación» (o tocar los teléfonos de la tarjeta) abre la invitación REAL funcionando dentro
  del marco de teléfono, a pantalla completa, con barra inferior: «Volver a la web», «Abrir como web ↗» y
  «Solicitar información». Flechas para pasar al siguiente diseño. En teléfonos ocupa toda la pantalla.
  Cada vista previa tiene su enlace para compartir (`?ver=ID`).
- «o ábrela como página web ↗» abre la URL registrada en una pestaña nueva.
- **Inicio**: los teléfonos muestran los diseños destacados; «Tócala para abrirla» carga la invitación en vivo dentro del teléfono.
- **¿Qué están festejando?**: una tarjeta por categoría (Bodas, XV años, Bautizos, Baby shower, Cumpleaños, Otras…).
  Las categorías sin diseños aparecen como «Próximamente» y llevan a WhatsApp. El menú incluye Bodas, XV años y Más fiestas.
- Tarjetas con **3 teléfonos** (portada al centro y las capturas 2 y 3 a los lados) cuando cargas capturas adicionales en el panel.
- Las invitaciones deben permitir mostrarse dentro de otra página. Las publicadas en GitHub Pages lo permiten; si alguna
  no carga dentro del teléfono, aparece «¿No carga? Ábrela como web».
- «Solicitar información» abre WhatsApp (`wa.me/529613805924`) con el mensaje y el nombre del diseño.
- Los teléfonos del inicio muestran las portadas de los diseños **destacados** (y después de los demás).

## Recomendaciones para las portadas

- Imagen **vertical 9:16** (por ejemplo 1080 × 1920 px): se muestra dentro de un teléfono de proporción real.
- Lo importante del diseño, en la mitad superior (la imagen se ajusta desde arriba).
- Capturas 2 y 3 (opcionales): otras pantallas de la invitación (sobre, galería, confirmación…).
- Si la subes desde el panel, se reduce y comprime automáticamente antes de guardarse en Google Drive.

## Seguridad

- Este sitio es estático y público: no contiene contraseñas, tokens ni datos bancarios.
- Incluye una política de seguridad de contenido (CSP) que solo permite scripts propios y de Apps Script.
  Si algún día cambias de proveedor de backend, actualiza la etiqueta `Content-Security-Policy` de `index.html`.
- El enlace del engrane lleva `rel="nofollow"`; la protección real del panel es la autenticación en el servidor.

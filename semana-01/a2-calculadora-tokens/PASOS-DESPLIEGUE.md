# Pasos para subir la calculadora a Netlify (manual)

**Estado: vista previa lista, actividad NO completa.** Los 7 conteos aproximados (GPT-5.x, 2026-12-15) ya están integrados como tabla visible en la sección «Resultados registrados»; el formulario de la sección 6 empieza vacío y su JSON solo es `complete: true` si se vuelven a escribir. Subir el sitio no reemplaza esos conteos.

Carpeta a subir: `para-netlify/` (contiene solo `index.html`, copia byte a byte de `calculadora-tokens.html`, sin recursos externos en tiempo de ejecución). No necesita `_redirects`, CI, `package.json` ni credenciales.

## Pasos (los haces tú, con tu cuenta)
1. Abre `https://app.netlify.com/drop` en **tu propia cuenta**.
2. Arrastra la **carpeta `para-netlify`** (no la carpeta padre `A2-calculadora-tokens` ni el archivo suelto con otra raíz). La raíz publicada debe tener `index.html`.
3. Copia la URL pública que Netlify genere.
4. Pruébala en una ventana de incógnito: que abra sin iniciar sesión, que recargue bien y que se vea en el móvil.

## Qué no está verificado
- No hay URL pública, cuenta ni plan asumidos; el agente no desplegó nada.
- Cargos adicionales o reglas del plan de alojamiento: no verificados; no se afirma que sea gratis o ilimitado.
- La consigna acepta un enlace o un archivo HTML.

## Antes de la entrega final
- Los conteos manuales ya están integrados en la página (tabla fija). Lo que se escriba en el formulario en la página **no se guarda solo** (se pierde al recargar).
- El JSON descargado **no se sincroniza** con el HTML ni con el sitio desplegado. Debes exportarlo; luego los datos verificados se integran al HTML (o se incluyen resultados visibles en el README), se actualiza `index.html` y se vuelve a desplegar.
- El conteo viene de otra herramienta: se marca **aproximado**, y el costo derivado también.
- Entrega también `resultados-pruebas-registrados.json` (`complete: true`, `approximate: true`).

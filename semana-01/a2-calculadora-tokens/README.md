# Calculadora de tokens y costos (Actividad 2)

Calculadora HTML autocontenida y sin conexión. **Estado: T1 (app, estilo Riwi AI, contextos y comprobaciones) listo; T2 (7 conteos manuales de tokenizador, GPT-5.x, aproximados) registrados el 2026-12-15; pendiente del usuario.**

## Cómo abrirla y comprobarla
- Abrir: doble clic en `calculadora-tokens.html` (o `xdg-open calculadora-tokens.html`). No hace solicitudes de red ni guarda nada.
- Fuente de diseño idéntica byte a byte: `design/calculadora-tokens-riwi/01-calculadora.html`.
- Pruebas de cálculo (Node, sin dependencias): `node --test calculadora.test.cjs`
- Pruebas de navegador (Chromium con sandbox, perfil temporal): `node browser.checks.cjs`
- En la página, el botón **Ejecutar pruebas de cálculo** corre las funciones `assert` internas del mismo núcleo.

## Requisitos de la actividad y dónde se cumplen
| Requisito | Dónde |
|---|---|
| Dos modelos seleccionables con fuente, fecha y tarifas | Sección 1 y «Fuentes» |
| Tokens de entrada y salida por separado y su origen | Sección 1 (selector «Origen de estos tokens») |
| Costo por llamada y proyección 100/1.000/10.000 frente a USD 25 | Sección 2 |
| Tres pruebas + caso 3 recortado y su evidencia | Sección 6 y «Resultados registrados» (7 conteos aproximados) |
| Dos versiones de contexto del asistente (completo / recortado) | Sección 5 y archivos `contexto-completo.txt`, `contexto-recortado.txt` |
| Responsive (320, 390, 768, 1280, 1440 px) | Barra lateral en escritorio; menú superior con etiquetas en móvil/tablet |
| Decisión de lanzamiento | Sección 3 |
| Controles del curso, campo vacío ≠ 0 | Sección 4 y validación |

## Precios (captura, no ranking)
Tarifas en USD por 1 millón de tokens, catálogo público `https://openrouter.ai/api/v1/models`, captura 2026-12-15:
- `google/gemma-4-31b-it`: entrada 0.20, salida 0.40.
- `nvidia/nemotron-3-ultra-550b-a55b`: entrada 0.50, salida 2.20.

No son la factura de Lovable ni una afirmación de cuál modelo es mejor o está desplegado. Los cálculos usan enteros exactos (sin redondeo prematuro).

## Controles de entrenamiento (no son modelos reales)
Con 800 entrada / 300 salida: tarifas 2/10 → 0.0046 por llamada, 4.60 por 1.000 y 46.00 por 10.000 (excede USD 25); tarifas 0.10/0.50 → 0.23 por 1.000.

## Tokenizador manual (T2, registrado; referencia aproximada)
1. Abre un tokenizador web de tu elección y verifica qué codificación usa.
2. Copia cada texto de la sección 6 (cuadros copiables), pégalo y anota el conteo.
3. Escribe URL, codificación o modelo y fecha; si no coincide con Gemma/Nemotron, la página muestra aviso de aproximación.
4. Descarga el JSON con el botón (solo al hacer clic). Mientras falte algo exporta `complete: false`.

Textos: 1) `¿Hay envíos a Medellín?` 2) `¿Qué opción conviene? ¡Sólo puedo gastar $50.000!` 3) `El catálogo tiene nueve páginas. Mostraste una bici de aluminio y otra de acero. La usaré para ir al trabajo. ¿Cuál me recomiendas?` 3 recortado: sin «El catálogo tiene nueve páginas. » (sin afirmar una comparación empírica con un LLM). 5) Contexto completo del asistente (`contexto-completo.txt`, copia exacta de `../S7-tokens-costos/entrada-ejemplo.txt`, 749 caracteres); 6) Contexto recortado (`contexto-recortado.txt`, 555 caracteres): se quitó solo la sección `[HISTORIAL RELEVANTE]`, porque el intercambio previo sobre `console.log` no hace falta para entender la pregunta sobre variables; se conservan `[SISTEMA]`, privacidad y la pregunta actual. Son propuestas redactadas, no el prompt desplegado; no se ejecutó ningún modelo. 7) Respuesta de ejemplo (`salida-ejemplo.txt`, ilustrativa, sin modificar). Los caracteres no son tokens: la comparación completo vs. recortado dice «Pendiente de conteos» hasta que registres ambos conteos y entonces muestra ahorro absoluto y %, marcado como aproximado si la codificación no es la del modelo, sin garantía de calidad. `resultados-pruebas.json` es la plantilla con siete entradas y `reference_count: null`.

## Organización pagadora y tope de USD 25 (simulación)
La organización que ofrece el asistente paga. Propuesta: preferir la entrada recortada, sujeta a validar el contenido. Se conserva contexto de sistema y seguridad, último historial relevante y la pregunta actual; se recortan páginas de catálogo. Al llegar a USD 25 se bloquearían nuevas consultas; con exactamente 25 el presupuesto queda agotado. Es solo una simulación: no es un control de facturación y no envía solicitudes.

## Qué está pendiente / no se afirma
- Los 7 conteos vienen de `https://platform.openai.com/tokenizer` (codificación mostrada `GPT-5.x`, 2026-12-15) y son aproximados para Gemma/Nemotron. Están en `resultados-pruebas-registrados.json` y en la sección «Resultados registrados» de la página; `resultados-pruebas.json` es la plantilla vacía que usan las pruebas.
- Sin llamadas a modelos de pago, ni SDK, ni medición con `usage`.
- Estilo: adaptado (no clon exacto) de la identidad pública de Riwi AI con fuentes del sistema; sin recursos remotos.
- Responsive verificado con Chromium headless en 1440, 1280, 768, 390 y 320 px (sin desborde horizontal del documento; las tablas tienen su propio scroll). No se probó en dispositivos reales ni con zoom del navegador al 200 %.

## Estructura del repo
- `para-netlify/index.html`: copia exacta que se publica en Netlify.
- `fuentes-s7/`: textos de ejemplo de la sesión 7 usados como contexto completo y respuesta.
- `resultados-pruebas.json`: plantilla vacía (las pruebas la exigen pendiente).
- `resultados-pruebas-registrados.json`: los 7 conteos manuales (`complete: true`, `approximate: true`).
- `guia-sustentacion.*`: guía para exponer la calculadora.
- Pruebas: `node --test calculadora.test.cjs` y `node browser.checks.cjs`.

## Enlace público
https://asistente-riwi-ia-calculadora-tokens.netlify.app/ (publicada el 2026-12-15; contenido idéntico a `para-netlify/index.html`, salvo un comentario HTML que Netlify agrega).

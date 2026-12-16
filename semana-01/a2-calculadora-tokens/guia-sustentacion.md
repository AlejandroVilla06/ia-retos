# Guía de sustentación: calculadora de tokens (Actividad 2)

**Ruta estimada: 5–7 minutos, sin ensayar** (es un cálculo de lectura en voz alta, no un tiempo medido). Sigue las 7 secciones del menú de la página, en orden. Estado: los **7 conteos manuales ya están registrados** (GPT-5.x, 2026-12-15, aproximados), en la tabla «Resultados registrados».

## Antes de hablar: la limitación que más van a preguntar

> **«Pero si no son los mismos modelos, ¿qué?»**

| Qué | Respuesta corta |
|---|---|
| El problema | Un tokenizador web (por ejemplo el de OpenAI) **no cuenta los tokens exactos de Gemma 4 ni de Nemotron 3 Ultra**. El mismo texto puede dar números distintos en tokenizadores distintos. |
| Lo que dice el curso | «Si no corresponde al modelo que quieren presupuestar, marquen el conteo como aproximado.» |
| Qué se marca aproximado | **Todo el escenario de costo**, no solo el conteo de referencia: si los tokens son aproximados, el costo por llamada y las proyecciones también. |
| Qué se anota | URL de la herramienta, **codificación o modelo que la página muestre**, fecha y número. |
| Lo que NO se afirma | Que dos nombres «parecidos» o el mismo proveedor implican la misma codificación. Solo se dice «misma codificación» si la página lo muestra tal cual. |
| Para ser exacto | Haría falta el tokenizador del propio modelo o el campo `usage` de una llamada real. **No es requisito** de la actividad: no exige llamadas de pago ni construir un tokenizador. |

**Frase para decir:** «El conteo viene de otra herramienta, por eso lo presento como aproximado, y el costo que sale de él también. Sirve para comparar órdenes de magnitud y decidir; no es lo que facturaría cada modelo.»

La página muestra un aviso de aproximación cuando la codificación escrita no coincide con el modelo elegido. **Dilo igual en voz alta** para el escenario completo.

## Preparación (1 minuto, sin hablar)
- Abre `index.html` (o tu enlace de Netlify, si ya lo subiste). Valores por defecto: **800 de entrada, 300 de salida, 1000 consultas, Gemma 4**.
- Esos 800/300 son un **ejemplo FICTICIO**. No son tus conteos.
- Tarifas congeladas (captura de OpenRouter, 15 dic 2026): son precios de referencia, **no la factura real de Lovable**.

| Modelo | Entrada USD/1M | Salida USD/1M |
|---|---|---|
| `google/gemma-4-31b-it` | 0.20 | 0.40 |
| `nvidia/nemotron-3-ultra-550b-a55b` | 0.50 | 2.20 |

## Sección 1 · Modelo y tokens (≈1 min)
- **En pantalla:** dos modelos para elegir, campos «Tokens de entrada» y «Tokens de salida», «Origen de estos tokens» y «Consultas a proyectar». Debajo, el escenario diario opcional.
- **Señalá:** el modelo marcado (Gemma), los dos campos 800 y 300, y el selector de origen (dice «Ejemplo ficticio»).
- **Podés decir:** «Elegí dos modelos de pago con su fuente, fecha y tarifa. Entrada y salida van separadas porque se cobran a precios distintos. Los 800 y 300 son un ejemplo ficticio hasta tener mis conteos.»
- **Qué significa:** un **token** es un trozo de texto (no una palabra). El precio es **por millón de tokens**, no por consulta. Entrada = instrucciones + historial relevante + pregunta. Salida = la respuesta del modelo; puede variar, no hay proporción fija entrada/salida.
- **Campo vacío vs. 0:** borra la entrada: el resultado muestra **—** (no calcula). Escribe 0: es válido y calcula. Un campo vacío no se convierte en cero en silencio.

## Sección 2 · Resultado (≈1,5 min)
- **En pantalla:** tabla de costo por llamada y proyección frente a USD 25.
- **Señalá:** las filas Entrada, Salida y «Total por llamada»; luego la tabla de 100 / 1.000 / 10.000.
- **Podés decir:** «Gemma: 800 × 0.20 / 1M = 0.00016 de entrada; 300 × 0.40 / 1M = 0.00012 de salida. Total 0.00028 por llamada.»
- **Qué significa:** el costo total es **entrada + salida**, no solo un precio unitario.

| Consultas | Gemma 4 (800/300) | Nemotron 3 Ultra (800/300) |
|---|---|---|
| Por llamada | USD 0.00028 | USD 0.00106 (0.0004 + 0.00066) |
| 100 | 0.028 | 0.106 |
| 1.000 | 0.28 | 1.06 |
| 10.000 | 2.80 | 10.60 |

Ambos caben en USD 25 a 10.000 consultas. **Todo aproximado** (ver la limitación de arriba).

**Escenario diario (opcional):** 100 usuarios × 5 consultas = 500 llamadas/día → Gemma USD 0.14 al día; Nemotron USD 0.53.

## Sección 3 · Decisión de lanzamiento (≈1 min)
- **En pantalla:** cuatro viñetas: quién paga, qué contexto se conserva, propuesta de entrada y qué pasa al llegar a USD 25.
- **Señalá:** «Quién paga» y «Al llegar a USD 25».
- **Podés decir:** «Paga la organización que ofrece el asistente. Recomiendo bloquear nuevas consultas al llegar a USD 25. Es una política simulada: la calculadora no cobra ni bloquea nada.»
- **Demo del tope:** elige **Nemotron**, deja 800/300 y cambia el volumen a **30000**: da **USD 31.80, mayor que 25**. Luego **restaura 1000**. (Con Gemma, 30.000 llamadas serían USD 8.40.)
- **Qué significa:** USD 25 es el presupuesto. «Bloquear» es una recomendación; no hay facturación ni bloqueo configurados. La calculadora es un escenario de costo fuera de línea, no el control de un chatbot desplegado.

## Sección 4 · Controles del curso (≈1 min)
- **En pantalla:** tabla de controles con tarifas de entrenamiento y botón «Ejecutar pruebas de cálculo».
- **Señalá:** fila 2/10 y fila 0.10/0.50, y luego el botón.
- **Podés decir:** «Con tarifas de clase 2/10, 800/300 da 0.0046 por llamada y USD 4.60 por 1.000. Con 0.10/0.50, USD 0.23 por 1.000.»
- **Por qué 4.60 y no 0.28:** porque son **tarifas distintas** (2/10 frente a 0.20/0.40), no un error. Son números de entrenamiento, no modelos reales.
- **Qué significa:** confirma que el cálculo da los resultados esperados por el curso. El botón corre pruebas de cálculo internas; no demuestra viabilidad real de un lanzamiento.

## Sección 5 · Contextos (≈45 s)
- **En pantalla:** explicación de contexto completo frente a recortado; texto del ahorro.
- **Señalá:** «Qué se quitó y por qué».
- **Podés decir:** «Preparé dos versiones del mismo contexto del asistente. El completo tiene 749 caracteres; el recortado, 555. Son **caracteres, no tokens**.»
- **Qué significa:** al recortado solo se le quitó el historial previo sobre `console.log`; conserva instrucciones de sistema, privacidad y la pregunta. Es una propuesta; **no se probó la calidad de la respuesta** con ningún modelo. Dos contextos = comparar cuánto se ahorra al recortar.
- La comparación del formulario dice **«Pendiente de conteos»** hasta que se escriban ambos números; con 0 en el completo no divide. Con los reales: 184 → 137, ahorro 47 tokens (25.54 %).

## Sección 6 · Evidencia manual (≈1 min)
- **En pantalla:** URL, codificación, fecha, 7 registros, botón «Descargar JSON»; más abajo, la tabla «Resultados registrados».
- **Señalá:** la tabla «Resultados registrados» (8, 15, 33, 27, 184, 137, 117 tokens) y el aviso de aproximación.
- **Podés decir:** «Conté los 7 textos a mano en el tokenizador web de OpenAI (GPT-5.x, 15 dic 2026): 8, 15, 33, 27, 184, 137 y 117 tokens. Son aproximados para Gemma y Nemotron.»
- **Qué significa:** los 7 son 3 casos, el caso 3 recortado, mis dos contextos y la respuesta de ejemplo; **no son 7 tareas aparte**. No hay que construir un tokenizador ni pagar una API.
- **Guardado:** la página **no guarda** lo escrito (sin `localStorage`); al recargar se pierde. Descarga el JSON antes de cerrar. `complete: false` = no terminado. El JSON **no actualiza solo** el sitio publicado.
- **Herramienta:** `https://platform.openai.com/tokenizer`, con tu propio navegador y cuenta si pide algo. Puede no ofrecer la opción de codificación que esperas: anota **lo que veas** (captura de pantalla si no es claro) y usa la misma herramienta para todas las comparaciones.

### Los cuatro textos oficiales (copiar tal cual)
1. `¿Hay envíos a Medellín?`
2. `¿Qué opción conviene? ¡Sólo puedo gastar $50.000!`
3. `El catálogo tiene nueve páginas. Mostraste una bici de aluminio y otra de acero. La usaré para ir al trabajo. ¿Cuál me recomiendas?`
4. (caso 3 recortado) `Mostraste una bici de aluminio y otra de acero. La usaré para ir al trabajo. ¿Cuál me recomiendas?`

El contexto completo, el recortado y la respuesta de ejemplo se copian desde los cuadros de la sección 6 de la página (no se repiten aquí).

## Sección 7 · Fuentes (≈30 s)
- **En pantalla:** fuentes de precios, tarifas de entrenamiento y estilo.
- **Señalá:** `openrouter.ai/api/v1/models` y la fecha.
- **Podés decir:** «Precios de OpenRouter capturados el 15 de diciembre de 2026. Son de referencia, no la factura de Lovable. La página es HTML estático: no llama a ninguna API ni a un modelo.»
- **Qué significa:** los precios pueden cambiar; el modelo real de Lovable **no lo sé** y no lo afirmo.

## Preguntas probables del profesor
| Pregunta | Respuesta concreta |
|---|---|
| ¿Por qué se cobra por millón de tokens? | Es la unidad de los proveedores; el costo por consulta sale de multiplicar tokens × tarifa / 1.000.000. |
| ¿Entrada y salida cuestan igual? | No: Gemma 0.20 vs 0.40; Nemotron 0.50 vs 2.20. Por eso van separadas. |
| ¿Y el costo total? | Entrada + salida por llamada (0.00028 en Gemma), luego × consultas. No es una sola tarifa. |
| ¿Por qué Gemma no es Gemini? | Son modelos distintos; usé Gemma 4 31B como alternativa de pago con precio público. No afirmo que Lovable use ninguno. |
| ¿Por qué 4.60 en clase y 0.28 en el suyo? | Tarifas distintas (2/10 vs 0.20/0.40); mismo 800/300. No es un error. |
| ¿Para qué dos contextos? | Para ver el efecto de recortar historial: comparo los tokens de ambos cuando tenga los conteos. |
| ¿Por qué hace falta evidencia manual? | La consigna pide conteos de tokenizador; los 800/300 iniciales son un ejemplo ficticio y los reales son 184 de entrada y 117 de salida. |
| ¿Qué no han medido? | El uso real (`usage`) de un modelo y la calidad de la respuesta con el contexto recortado. |
| ¿Qué modelo usa realmente Lovable? | No lo sé ni lo afirmo; mis modelos son alternativas con precio público. |
| ¿Quién paga? | La organización que ofrece el asistente (decisión simulada). |
| ¿Qué significa 25? | Presupuesto en USD; propongo bloquear nuevas consultas al llegar. No hay bloqueo real configurado. |
| ¿Cómo funciona desplegada sin API? | Es HTML estático: calcula en el navegador, sin red ni modelos. |
| ¿Los conteos son exactos? | No: la herramienta puede no ser el tokenizador de Gemma/Nemotron; se marca aproximado, costo incluido. |

## Tarjeta de 1 minuto
1. **Qué es:** calculadora local de costo de tokens; los 800/300 son **ejemplo ficticio**.
2. **Cuentas:** Gemma 0.00028 por llamada; 1.000 = 0.28; 10.000 = 2.80. Nemotron 0.00106; 1.000 = 1.06; 10.000 = 10.60.
3. **Tope:** USD 25; Nemotron con 30.000 = 31.80 (excede). Recomiendo bloquear; es simulación.
4. **Clase:** 2/10 → 4.60 por 1.000 (tarifas distintas, no error).
5. **Contextos:** 749 vs 555 **caracteres**, no tokens.
6. **Evidencia:** 7 conteos manuales (184 completo → 137 recortado, ahorra 47 = 25.54 %); el costo es **aproximado** porque el tokenizador web puede no ser el del modelo.
7. **Cierre:** «Las tarifas son referencia de OpenRouter; no sé qué modelo usa Lovable y no inventé conteos.»

## Con tus conteos reales (aproximados, GPT-5.x)
Entrada completa 184, recortada 137, salida 117. Costo por 1.000 llamadas: Gemma 0.0836 / 0.0742; Nemotron 0.3494 / 0.3259 (USD). Con 10.000: Gemma 0.836 / 0.742; Nemotron 3.494 / 3.259. Todo muy por debajo de USD 25. No se probó la calidad de la respuesta con el contexto recortado.

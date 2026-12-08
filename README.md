# Comparador de código

App local para comparar los modelos de OpenCode, Cursor, Claude, GPT, Gemini, Copilot y Codex. El precio sale de la API de OpenRouter. El índice de código queda vacío cuando esa API no trae coding_index.

## Ejecutar

1. Instala las dependencias con `npm install`.
2. Ejecuta `npm test`. El comando termina en 0 cuando el catálogo parsea y las fórmulas dan los valores fijados.
3. Ejecuta `npm run dev` y abre la URL que imprime Vite.
4. Ejecuta `npm run build` para comprobar los tipos y generar `dist`.

La vista Metodología define la tarea de 8000 tokens de entrada y 1500 de salida, los pesos del índice de código y el significado de verificado, informado y estimado.

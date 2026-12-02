# 008 · Chat determinista, sin cifras generadas

**Contexto.** «Pregúntale a Ritmo» no puede inventar cifras ni productos y debe citar su fuente. En el rol Cliente habla solo de su hogar y nunca de mora.

**Decisión.** `features/chat/responder.ts` trabaja en orden:

1. Reglas: aparatos y marcas, ubicación, contratación y, para el cliente, otros hogares y mora.
2. Intenciones por rol (`intents.ts`): patrón → consulta a los datos ya entregados por `services/` → plantilla con cifras, fuente y botones.
3. Sin coincidencia: «Todavía no tengo evidencia» y 3 preguntas sugeridas.

Las cifras salen de los datos o de las funciones puras de `domain/`.

**Alternativas.** Un LLM con los datos como contexto: más flexible, pero puede alucinar números y no garantiza el filtro de rol.

**Consecuencias.** Respuestas reproducibles y probadas (`responder.test.ts`). Las preguntas fuera del catálogo reciben el estado «chat sin respuesta». Para ampliarlo, se agrega una intención con su prueba.

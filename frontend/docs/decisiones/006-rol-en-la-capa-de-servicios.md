# 006 · Rol aplicado en la capa de servicios

**Contexto.** Regla del reto: el cliente nunca ve otros hogares ni su probabilidad de mora.

**Decisión.**

- `clienteService` devuelve un `HogarCliente` armado con una **lista blanca** de campos (sin `mora` ni `prioridad`).
- El contexto del cliente no trae alertas, caídas ni supuestos de mora.
- Las páginas del cliente solo pueden usar `useCliente()`.
- El chat del cliente recibe ese mismo objeto y además tiene reglas que rechazan preguntas por otros hogares o por la mora.

**Alternativas.** Ocultar los datos en la interfaz: es frágil, porque el dato llega igual al navegador y a las herramientas de desarrollo.

**Consecuencias.** `src/services/clienteService.test.ts` verifica que el JSON que recibe el cliente no contiene ningún otro código de hogar ni la probabilidad de mora.

Límite de la demo: los JSON viajan juntos al navegador. Con un back real, el filtro debe vivir en el servidor con la misma lista blanca.

**Actualización: datos del notebook.** En el notebook, el subíndice «pago» del ICE es `100 × (1 − probabilidad de mora)`. Mostrarlo al cliente, o mostrarle el ICE completo junto con los otros 4 subíndices y sus pesos, permitiría despejar su probabilidad. Por eso `clienteService`:

- quita el subíndice de pago;
- calcula la nota del cliente con la misma fórmula del notebook, pero solo con las 4 partes de energía y sus pesos renormalizados (`domain/ice.ts`);
- quita el producto Prepago, cuya evidencia en la receta es la probabilidad de mora.

EPM ve el ICE completo del notebook.

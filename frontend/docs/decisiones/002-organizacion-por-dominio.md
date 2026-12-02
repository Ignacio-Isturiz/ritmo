# 002 · Organización por dominio

**Contexto.** 26 rutas que comparten piezas (nota, pistas, plan, recibo) entre el rol Cliente y la ficha EPM.

**Decisión.** Capas:

- `ui/` y `charts/`: sin datos.
- `features/<dominio>/`: componentes con lógica del negocio.
- `domain/`: tipos y funciones puras.
- `services/`: acceso a datos por rol.
- `pages/`: solo componen.

ESLint prohíbe que `ui/` y `charts/` importen `services/`, `data/` o `features/`, y que `pages/`, `features/` y `app/` lean `data/`.

**Alternativas.**

- Carpetas por tipo (`components/`, `hooks/`…): mezclan dominios y esconden dependencias.
- Carpetas por pantalla: duplican la nota y las pistas entre Cliente y EPM.

**Consecuencias.** La misma `PistaCard`, `PasoCard` e `Historial` sirven al cliente y a la ficha EPM. Cambiar la fuente de datos solo toca `services/`.

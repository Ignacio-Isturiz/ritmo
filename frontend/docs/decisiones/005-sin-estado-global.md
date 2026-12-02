# 005 · Sin gestor de estado global

**Contexto.** Los datos son de solo lectura. Lo único que cambia es la interacción local: hora elegida, filtros, simuladores y pestañas de la ficha.

**Decisión.**

- Estado local con `useState`.
- Un contexto pequeño para el rol (`RoleProvider`).
- Un hook `useServicio` que expone cargando, listo o error y marca «sigue cargando» después de 8 s.
- `services/datos.ts` guarda en caché la carga de los JSON.

**Alternativas.** Redux, Zustand o React Query: resuelven sincronización y caché de servidor, que aquí no existen.

**Consecuencias.** Menos código y menos conceptos. Si llega un back con escritura, React Query encaja en `services/` sin tocar las páginas.

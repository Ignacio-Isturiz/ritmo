# 009 · Una sola configuración de navegación

**Contexto.** El diseño exige el mismo menú en PC (menú lateral con grupo «Más») y en celular (barra inferior con 4 secciones y «Más»), con los mismos íconos, nombres y orden.

**Decisión.** `src/config/nav.ts` es la única fuente:

- `Sidebar`, `BottomNav` y la pantalla «Más» se generan desde ahí.
- `itemActivo` resuelve la opción activa. La ficha marca «Prioridades» si se abrió desde allí.
- Las pestañas de las subsecciones viven en `config/tabs.ts`.

**Alternativas.** Dos menús escritos a mano: se desalinean con el primer cambio.

**Consecuencias.** `config/nav.test.tsx` comprueba que el menú lateral, la barra inferior y la pantalla «Más» tienen las mismas opciones en ambos roles.

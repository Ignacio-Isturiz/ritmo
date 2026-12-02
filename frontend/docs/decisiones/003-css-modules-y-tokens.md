# 003 · CSS Modules + tokens (sin Tailwind)

**Contexto.** El Sistema v2 fija 3 tamaños de letra, 4 radios y una paleta corta. Hay que respetarlo al píxel.

**Decisión.** `src/styles/tokens.css`, basado en `src/assets/tokens.css`, con variables CSS, y un CSS Module por componente. Utilidades globales mínimas: `.t-56`, `.t-24`, `.solo-pc`, `.solo-movil` y `.sr-only`.

**Alternativas.**

- Tailwind: las clases arbitrarias invitan a inventar tamaños fuera del sistema.
- CSS-in-JS: costo en tiempo de ejecución.
- Librerías de UI: estilo ajeno a la marca.

**Consecuencias.** Un tamaño o color nuevo exige tocar `tokens.css`, lo que hace visible cualquier desvío del sistema. Se añadieron tokens derivados solo para lograr contraste AA (`--amber-ink`, `--orange-ink`).

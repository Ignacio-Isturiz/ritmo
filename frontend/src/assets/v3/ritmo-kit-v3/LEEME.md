# Kit RITMO v3 (para Claude Code)

Copiar en `frontend/src/assets/v3/` (no en `public/`).

- `iconos-3d/<nombre>-<tono>.svg`: íconos con volumen. Tonos: `green` (sobre cuadro claro), `lime` (sobre cuadro oscuro), `ink` (sobre cuadro cítrico = ítem activo), `muted` (menú inactivo), `orange` (alertas), `white`.
  Cada SVG trae degradados con id propio: si se importan con `vite-plugin-svgr`, activar `prefixIds` en SVGO para que no choquen al repetirse en la misma pantalla. Alternativa simple: usarlos como `<img src>`.
- `tokens-v3.css`: variables nuevas y las clases de los cuadros 3D (`.tile-light`, `.tile-dark`, `.tile-lime`, `.tile-onGreen`, `.tile-navOff`, `.tile-peach`).
- `referencia-html/`: el HTML fuente de cada pantalla del lienzo (`E3-*` EPM, `C3-*` Cliente). Es REFERENCIA de medidas, colores, radios, sombras y layout. Ignorar las marcas `{{...}}`, `<sc-for>`, `<sc-if>` y la clase `DCLogic`: son del lienzo, no de React. No copiar el HTML tal cual: traducirlo a los componentes existentes.

# 001 · Vite + React + TypeScript

**Contexto.** App web de demo para un hackatón: muchas pantallas, dos roles, PC y celular, sin servidor propio obligatorio. El equipo ya conoce React.

**Decisión.** Vite + React 18 + TypeScript `strict` + react-router-dom 6. Las rutas de cada rol se cargan con `React.lazy`.

**Alternativas.** Next.js (SSR que no necesitamos y más configuración); Angular (más pesado para una demo); JavaScript sin tipos (errores al cambiar el contrato de datos).

**Consecuencias.** Arranque en menos de 1 s y un build estático que se sirve con nginx. Los tipos de `src/domain/types.ts` son el contrato con el modelo: si cambia, el compilador marca cada pantalla afectada.

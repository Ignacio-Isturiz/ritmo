# Ritmo · frontend (React + Vite + TypeScript)

Tres vistas: hogares por ICE (con filtro por banda y paginación en la URL), ficha de cada hogar e impacto.
Datos con `loader` de React Router; tipos generados desde el OpenAPI del backend.

## Arrancar

Con el backend corriendo en el puerto 8000 (Vite reenvía `/api` a él):

```powershell
cd frontend
npm install
npm run dev
```

Abre http://localhost:5173

## Scripts

| Script | Qué hace |
|---|---|
| `npm run dev` | servidor de desarrollo |
| `npm run build` | verifica tipos y genera `dist/` |
| `npm run lint` | oxlint |
| `npm run gen:api` | regenera `src/shared/api/schema.d.ts` desde `http://localhost:8000/openapi.json` (backend encendido) |

`gen:api` usa `npx openapi-typescript@7.13.0` porque esa herramienta pide TypeScript 5 y el proyecto usa TypeScript 7.

La página lleva `noindex`: son datos privados de hogares.

# Desplegar Ritmo en Vercel

Una sola función de Python sirve la API (`/api/v1`) y la app compilada. Todo pide usuario y contraseña.

## Qué se sube

Solo lo que copia `preparar.py` en `deploy/vercel/ritmo/`: código, `outputs/*.csv`, `models/*.json`,
las tablas de `data/` que usa el chat y la app compilada. `data/raw` y `.env` no se copian.
Subir los datos a Vercel fue aprobado por el usuario (2026-12-02).

## Pasos (desde la raíz del proyecto, en PowerShell)

Una sola vez:

```powershell
npm install -g vercel
```

```powershell
vercel login
```

Armar la carpeta (repetir cada vez que cambien el código o los resultados):

```powershell
.venv\Scripts\python deploy\vercel\preparar.py
```

Enlazar el proyecto (una sola vez; nombre sugerido: `ritmo`):

```powershell
vercel link --cwd deploy\vercel\ritmo
```

Variables (cada comando pide el valor; usa una contraseña larga):

```powershell
vercel env add RITMO_ACCESO_USUARIO production --cwd deploy\vercel\ritmo
```

```powershell
vercel env add RITMO_ACCESO_CLAVE production --cwd deploy\vercel\ritmo
```

Opcional, solo para el chat (ponle un límite de gasto a la clave):

```powershell
vercel env add ANTHROPIC_API_KEY production --cwd deploy\vercel\ritmo
```

Desplegar:

```powershell
vercel deploy --prod --cwd deploy\vercel\ritmo
```

## Después de desplegar, comprobar

1. En una ventana privada, la página pide contraseña.
2. Entran la lista de hogares, una ficha y el chat.

## Límites

- Primer despliegue (2026-12-02): https://ritmo-iota-seven.vercel.app, paquete de 323 MB (tope 500 MB).
- El despliegue automático desde GitHub está desconectado a propósito: el repositorio no trae los datos.
- El primer acceso tras un rato sin uso tarda más.
- El chat puede responder como máximo 300 s en el plan gratis.
- No hay límite de intentos de contraseña: usa una larga.
- El plan Hobby es para uso personal y no comercial.

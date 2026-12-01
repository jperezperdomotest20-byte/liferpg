# Sprites de Localidades y Avatar — LifeRPG Mapa Vivo

Aquí viven los sprites pixel art del módulo **Mapa Vivo** (`MapaView.tsx` / `WorldMap.tsx`).
Todos se renderizan con `imageRendering: "pixelated"` para conservar bordes nítidos sin suavizado.

## Archivos y dimensiones exactas

| Archivo | Dimensiones exactas | Formato | Uso |
| --- | --- | --- | --- |
| `loc-hogar.png` | **96 × 96 px** | PNG con transparencia (RGBA) | Localidad tipo `hogar` (santuario / punto de guardado) |
| `loc-gimnasio.png` | **96 × 96 px** | PNG con transparencia (RGBA) | Localidad tipo `gimnasio` (forja física / arena) |
| `loc-parque.png` | **96 × 96 px** | PNG con transparencia (RGBA) | Localidad tipo `parque` (aire libre / sendero) |
| `loc-trabajo.png` | **96 × 96 px** | PNG con transparencia (RGBA) | Localidad tipo `trabajo` (ciudadela / estudio) |
| `loc-cafeteria.png` | **96 × 96 px** | PNG con transparencia (RGBA) | Localidad tipo `cafeteria` (posada / descanso) |
| `avatar.png` | **48 × 48 px** | PNG con transparencia (RGBA) | Token del jugador sobre el mapa isométrico |

## Cómo sustituir los placeholders con tu propio pixel art

1. Dibujá tu sprite respetando una grilla pixelada (por ejemplo `24 × 24` escalado `×4` sin antialiasing a `96 × 96`, o `16 × 16` escalado `×3` a `48 × 48` para `avatar.png`).
2. Exportá en **PNG RGBA con fondo transparente** (dejá ~2 px de margen para que la silueta respire sobre la loseta isométrica).
3. Reemplazá el archivo en `public/locations/` manteniendo exactamente el mismo nombre en minúsculas.
4. No necesitás tocar ningún código ni migración: el mapa tomará tus nuevos sprites automáticamente en el siguiente build.

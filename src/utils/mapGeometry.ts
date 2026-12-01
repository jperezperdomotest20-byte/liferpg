export const MAP_GRID_SIZE = 8;

export const ISO_TILE_WIDTH = 94;
export const ISO_TILE_HEIGHT = 47;

export const MAP_VIEWBOX = {
  width: 860,
  height: 490,
  originX: 430,
  originY: 64,
} as const;

export interface GridCoord {
  grid_x: number;
  grid_y: number;
}

export interface IsoPoint {
  x: number;
  y: number;
}

export function clampGridCoord(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.max(0, Math.min(MAP_GRID_SIZE - 1, Math.round(value)));
}

/**
 * Convierte coordenadas lógicas (0..7, 0..7) al centro de su rombo isométrico SVG.
 */
export function gridToIso(gridX: number, gridY: number): IsoPoint {
  const gx = clampGridCoord(gridX);
  const gy = clampGridCoord(gridY);
  const x = MAP_VIEWBOX.originX + (gx - gy) * (ISO_TILE_WIDTH / 2);
  const y = MAP_VIEWBOX.originY + (gx + gy) * (ISO_TILE_HEIGHT / 2);
  return { x, y };
}

/**
 * Devuelve los 4 vértices del rombo isométrico en formato SVG `points`.
 */
export function getIsoTilePolygon(gridX: number, gridY: number): string {
  const center = gridToIso(gridX, gridY);
  const hw = ISO_TILE_WIDTH / 2;
  const hh = ISO_TILE_HEIGHT / 2;
  const top = `${center.x},${center.y - hh}`;
  const right = `${center.x + hw},${center.y}`;
  const bottom = `${center.x},${center.y + hh}`;
  const left = `${center.x - hw},${center.y}`;
  return `${top} ${right} ${bottom} ${left}`;
}

export function manhattanDistance(a: GridCoord, b: GridCoord): number {
  return Math.abs(a.grid_x - b.grid_x) + Math.abs(a.grid_y - b.grid_y);
}

/**
 * Duración calibrada de viaje (~800ms a ~1150ms), o 0ms si el usuario prefiere movimiento reducido.
 */
export function computeTravelDurationMs(
  from: GridCoord,
  to: GridCoord,
  reducedMotion = false
): number {
  if (reducedMotion) return 0;
  const dist = manhattanDistance(from, to);
  if (dist === 0) return 0;
  return Math.min(1150, Math.max(820, 720 + dist * 45));
}

function easeInOutCubic(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function interpolateIsoPosition(
  from: GridCoord,
  to: GridCoord,
  progress: number
): IsoPoint {
  const p0 = gridToIso(from.grid_x, from.grid_y);
  const p1 = gridToIso(to.grid_x, to.grid_y);
  const eased = easeInOutCubic(progress);
  return {
    x: p0.x + (p1.x - p0.x) * eased,
    y: p0.y + (p1.y - p0.y) * eased,
  };
}

export interface MapTrailSegment {
  id: string;
  from: IsoPoint;
  to: IsoPoint;
}

/**
 * Conecta localidades descubiertas usando un árbol de expansión mínimo simple
 * para dibujar senderos limpios sin saturar el mapa con líneas cruzadas.
 */
export function buildMapTrailSegments<T extends GridCoord & { id: string }>(
  locations: T[]
): MapTrailSegment[] {
  if (locations.length < 2) return [];

  const connected = new Set<string>([locations[0].id]);
  const segments: MapTrailSegment[] = [];

  while (connected.size < locations.length) {
    let bestFrom: T | null = null;
    let bestTo: T | null = null;
    let bestDist = Infinity;

    for (const src of locations) {
      if (!connected.has(src.id)) continue;
      for (const dst of locations) {
        if (connected.has(dst.id)) continue;
        const dist = manhattanDistance(src, dst);
        if (dist < bestDist) {
          bestDist = dist;
          bestFrom = src;
          bestTo = dst;
        }
      }
    }

    if (!bestFrom || !bestTo) break;
    connected.add(bestTo.id);
    segments.push({
      id: `${bestFrom.id}-${bestTo.id}`,
      from: gridToIso(bestFrom.grid_x, bestFrom.grid_y),
      to: gridToIso(bestTo.grid_x, bestTo.grid_y),
    });
  }

  return segments;
}

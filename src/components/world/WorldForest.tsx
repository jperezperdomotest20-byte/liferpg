import { memo, useMemo } from "react";
import type { IsoPoint } from "../../utils/mapGeometry";

export type ForestLayer = "background" | "foreground";
export type TreeTone = "deep" | "pine" | "moss";

interface TreePlacement {
  id: string;
  gx: number;
  gy: number;
  scale: number;
  tone: TreeTone;
}

export interface WorldForestProps {
  gridWidth: number;
  gridHeight: number;
  tileSize: { width: number; height: number };
  projection: (gridX: number, gridY: number) => IsoPoint;
  layer: ForestLayer;
}

const TONE_PALETTES: Record<
  ForestLayer,
  Record<
    TreeTone,
    {
      trunk: string;
      shadow: string;
      mid: string;
      crown: string;
      rim: string;
    }
  >
> = {
  background: {
    deep: {
      trunk: "#1a1324",
      shadow: "#121826",
      mid: "#172330",
      crown: "#1d2e38",
      rim: "#253b45",
    },
    pine: {
      trunk: "#1b1426",
      shadow: "#141d28",
      mid: "#192932",
      crown: "#20363c",
      rim: "#2a474c",
    },
    moss: {
      trunk: "#1c1524",
      shadow: "#161d24",
      mid: "#1c2b2c",
      crown: "#233736",
      rim: "#2e4844",
    },
  },
  foreground: {
    deep: {
      trunk: "#17101f",
      shadow: "#0c111b",
      mid: "#111b26",
      crown: "#182732",
      rim: "#273e4c",
    },
    pine: {
      trunk: "#191221",
      shadow: "#0e151e",
      mid: "#14222b",
      crown: "#1b3038",
      rim: "#2b4b54",
    },
    moss: {
      trunk: "#1a1320",
      shadow: "#10171b",
      mid: "#162426",
      crown: "#1e3232",
      rim: "#2f4d4a",
    },
  },
};

/**
 * Posiciones deterministas relativas a gridWidth / gridHeight (8x8):
 * gxOffset / gyOffset permiten posicionar fuera del claro sin modificar mapGeometry.ts.
 */
interface RelativeTreeSlot {
  id: string;
  rx: number;
  ry: number;
  scale: number;
  tone: TreeTone;
}

const BACKGROUND_TREE_SLOTS: readonly RelativeTreeSlot[] = [
  // Borde superior-izquierdo (detrás del claro)
  { id: "bg-ul-1", rx: -1.0, ry: 0.2, scale: 0.68, tone: "deep" },
  { id: "bg-ul-2", rx: -1.15, ry: 1.35, scale: 0.72, tone: "pine" },
  { id: "bg-ul-3", rx: -1.45, ry: 2.35, scale: 0.74, tone: "moss" },
  { id: "bg-ul-4", rx: -1.1, ry: 3.35, scale: 0.69, tone: "deep" },
  { id: "bg-ul-5", rx: -1.55, ry: 4.4, scale: 0.75, tone: "pine" },
  { id: "bg-ul-6", rx: -1.05, ry: 5.3, scale: 0.7, tone: "moss" },
  { id: "bg-ul-7", rx: -1.45, ry: 6.2, scale: 0.73, tone: "deep" },

  // Borde superior-derecho (detrás del claro)
  { id: "bg-ur-1", rx: 0.2, ry: -1.0, scale: 0.68, tone: "pine" },
  { id: "bg-ur-2", rx: 1.35, ry: -1.15, scale: 0.72, tone: "deep" },
  { id: "bg-ur-3", rx: 2.35, ry: -1.45, scale: 0.74, tone: "moss" },
  { id: "bg-ur-4", rx: 3.35, ry: -1.1, scale: 0.69, tone: "pine" },
  { id: "bg-ur-5", rx: 4.4, ry: -1.55, scale: 0.75, tone: "deep" },
  { id: "bg-ur-6", rx: 5.3, ry: -1.05, scale: 0.7, tone: "moss" },
  { id: "bg-ur-7", rx: 6.2, ry: -1.45, scale: 0.73, tone: "pine" },

  // Segunda fila lejana en las esquinas superiores
  { id: "bg-far-1", rx: -2.45, ry: 2.7, scale: 0.64, tone: "deep" },
  { id: "bg-far-2", rx: -2.5, ry: 4.1, scale: 0.66, tone: "moss" },
  { id: "bg-far-3", rx: -2.35, ry: 5.65, scale: 0.65, tone: "deep" },
  { id: "bg-far-4", rx: 2.7, ry: -2.45, scale: 0.64, tone: "deep" },
  { id: "bg-far-5", rx: 4.1, ry: -2.5, scale: 0.66, tone: "pine" },
  { id: "bg-far-6", rx: 5.65, ry: -2.35, scale: 0.65, tone: "deep" },
];

function buildForegroundSlots(
  gridWidth: number,
  gridHeight: number
): TreePlacement[] {
  const maxX = gridWidth;
  const maxY = gridHeight;
  return [
    // Borde inferior-izquierdo (oclusión parcial estética si el avatar pisa el borde)
    { id: "fg-ll-1", gx: 0.55, gy: maxY - 0.1, scale: 1.06, tone: "pine" },
    { id: "fg-ll-2", gx: 1.9, gy: maxY + 0.05, scale: 1.12, tone: "deep" },
    { id: "fg-ll-3", gx: 3.3, gy: maxY + 0.1, scale: 1.08, tone: "moss" },
    { id: "fg-ll-4", gx: 4.7, gy: maxY + 0.1, scale: 1.14, tone: "pine" },
    { id: "fg-ll-5", gx: 6.1, gy: maxY + 0.12, scale: 1.08, tone: "deep" },

    // Borde inferior-derecho
    { id: "fg-lr-1", gx: maxX - 0.1, gy: 0.55, scale: 1.06, tone: "moss" },
    { id: "fg-lr-2", gx: maxX + 0.05, gy: 1.9, scale: 1.12, tone: "deep" },
    { id: "fg-lr-3", gx: maxX + 0.1, gy: 3.3, scale: 1.08, tone: "pine" },
    { id: "fg-lr-4", gx: maxX + 0.1, gy: 4.7, scale: 1.14, tone: "moss" },
    { id: "fg-lr-5", gx: maxX + 0.12, gy: 6.1, scale: 1.08, tone: "deep" },

    // Cierre inferior y flancos exteriores profundos
    { id: "fg-bot-1", gx: maxX - 0.4, gy: maxY + 0.35, scale: 1.04, tone: "pine" },
    { id: "fg-bot-2", gx: maxX + 0.35, gy: maxY - 0.4, scale: 1.04, tone: "moss" },
    { id: "fg-outer-1", gx: 1.65, gy: maxY + 1.5, scale: 1.15, tone: "deep" },
    { id: "fg-outer-2", gx: 3.15, gy: maxY + 1.7, scale: 1.18, tone: "pine" },
    { id: "fg-outer-3", gx: 4.85, gy: maxY + 1.65, scale: 1.16, tone: "deep" },
    { id: "fg-outer-4", gx: 6.45, gy: maxY + 1.55, scale: 1.14, tone: "moss" },
    { id: "fg-outer-5", gx: maxX + 1.5, gy: 1.65, scale: 1.15, tone: "deep" },
    { id: "fg-outer-6", gx: maxX + 1.7, gy: 3.15, scale: 1.18, tone: "moss" },
    { id: "fg-outer-7", gx: maxX + 1.65, gy: 4.85, scale: 1.16, tone: "deep" },
    { id: "fg-outer-8", gx: maxX + 1.55, gy: 6.45, scale: 1.14, tone: "pine" },
  ];
}

interface TreeSpriteProps {
  x: number;
  y: number;
  scale: number;
  tone: TreeTone;
  variant: ForestLayer;
}

const TreeSprite = memo(function TreeSprite({
  x,
  y,
  scale,
  tone,
  variant,
}: TreeSpriteProps) {
  const palette = TONE_PALETTES[variant][tone];

  if (variant === "background") {
    return (
      <g transform={`translate(${x}, ${y}) scale(${scale})`}>
        {/* Sombra de base */}
        <ellipse cx={0} cy={2} rx={15} ry={6} fill="rgba(5, 4, 10, 0.55)" />
        {/* Tronco pixelado */}
        <rect x={-3} y={-10} width={6} height={11} fill={palette.trunk} />
        {/* Copa escalonada simple (sin detalle fino para profundidad) */}
        <rect x={-15} y={-22} width={30} height={13} fill={palette.shadow} />
        <rect x={-12} y={-32} width={24} height={12} fill={palette.mid} />
        <rect x={-8} y={-40} width={16} height={10} fill={palette.crown} />
        <rect x={-4} y={-45} width={8} height={6} fill={palette.rim} />
      </g>
    );
  }

  return (
    <g
      transform={`translate(${x}, ${y}) scale(${scale})`}
      opacity={0.93}
    >
      {/* Sombra de primer plano */}
      <ellipse cx={0} cy={2} rx={17} ry={6.5} fill="rgba(4, 3, 9, 0.68)" />
      {/* Tronco pixelado con corteza */}
      <rect x={-4} y={-12} width={8} height={13} fill={palette.trunk} />
      <rect x={-2} y={-10} width={2} height={9} fill={palette.shadow} />
      {/* Copa pixelada definida en 4 niveles */}
      <rect x={-17} y={-22} width={34} height={11} fill={palette.shadow} />
      <rect x={-14} y={-31} width={28} height={11} fill={palette.mid} />
      <rect x={-10} y={-39} width={20} height={10} fill={palette.crown} />
      <rect x={-5} y={-45} width={10} height={7} fill={palette.crown} />
      {/* Borde pixelado sutil en la cima para separar silueta */}
      <rect x={-3} y={-47} width={6} height={2} fill={palette.rim} />
      <rect x={-8} y={-39} width={4} height={2} fill={palette.rim} />
    </g>
  );
});

/**
 * Calibra proyección lineal usando exclusivamente la función `projection`
 * recibida (gridToIso de mapGeometry.ts) sin modificar el archivo de geometría.
 */
function projectExtendedGrid(
  gx: number,
  gy: number,
  tileSize: { width: number; height: number },
  projection: (gridX: number, gridY: number) => IsoPoint
): IsoPoint {
  const origin = projection(0, 0);
  const px = projection(1, 0);
  const py = projection(0, 1);

  const stepXx = px.x - origin.x || tileSize.width / 2;
  const stepXy = px.y - origin.y || tileSize.height / 2;
  const stepYx = py.x - origin.x || -tileSize.width / 2;
  const stepYy = py.y - origin.y || tileSize.height / 2;

  return {
    x: origin.x + gx * stepXx + gy * stepYx,
    y: origin.y + gx * stepXy + gy * stepYy,
  };
}

const WorldForest = memo(function WorldForest({
  gridWidth,
  gridHeight,
  tileSize,
  projection,
  layer,
}: WorldForestProps) {
  const projectedTrees = useMemo(() => {
    const rawTrees: TreePlacement[] =
      layer === "background"
        ? BACKGROUND_TREE_SLOTS.map((slot) => ({
            id: slot.id,
            gx: slot.rx,
            gy: slot.ry,
            scale: slot.scale,
            tone: slot.tone,
          }))
        : buildForegroundSlots(gridWidth, gridHeight);

    const sorted = [...rawTrees].sort((a, b) => a.gx + a.gy - (b.gx + b.gy));
    return sorted.map((tree) => ({
      ...tree,
      point: projectExtendedGrid(tree.gx, tree.gy, tileSize, projection),
    }));
  }, [gridHeight, gridWidth, layer, projection, tileSize]);

  return (
    <g
      pointerEvents="none"
      aria-hidden="true"
      data-forest-layer={layer}
    >
      {projectedTrees.map((tree) => (
        <TreeSprite
          key={tree.id}
          x={tree.point.x}
          y={tree.point.y}
          scale={tree.scale}
          tone={tree.tone}
          variant={layer}
        />
      ))}
    </g>
  );
});

export default WorldForest;

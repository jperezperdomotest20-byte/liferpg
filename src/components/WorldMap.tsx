import { useRef, useState } from "react";
import {
  buildMapTrailSegments,
  getIsoTilePolygon,
  gridToIso,
  ISO_TILE_HEIGHT,
  ISO_TILE_WIDTH,
  MAP_GRID_SIZE,
  MAP_VIEWBOX,
  type IsoPoint,
} from "../utils/mapGeometry";
import {
  AVATAR_SPRITE_PATH,
  getLocationSpritePath,
  LOCATION_TYPE_SPECS,
  type MapLocation,
} from "../utils/mapSelectors";
import LocationBase from "./world/LocationBase";
import WorldForest from "./world/WorldForest";

const FOREST_TILE_SIZE = {
  width: ISO_TILE_WIDTH,
  height: ISO_TILE_HEIGHT,
} as const;

const CLEARING_RIM_POINTS = "430,35 816,228.5 430,422 44,228.5";

interface WorldMapProps {
  locations: MapLocation[];
  activeLocationId: string | null;
  selectedLocationId: string | null;
  avatarPoint: IsoPoint | null;
  isTraveling: boolean;
  onSelectLocation: (location: MapLocation) => void;
  onSelectEmptyTile?: (gridX: number, gridY: number) => void;
}

const AMBIENT_SPARKS = [
  { id: "s1", x: 140, y: 110, r: 2, color: "#5de6ff", delay: "0s" },
  { id: "s2", x: 720, y: 120, r: 2, color: "#ffe285", delay: "1.1s" },
  { id: "s3", x: 210, y: 370, r: 1.8, color: "#cfbeff", delay: "0.6s" },
  { id: "s4", x: 660, y: 360, r: 2, color: "#5de6ff", delay: "1.8s" },
  { id: "s5", x: 430, y: 42, r: 2.2, color: "#ffe285", delay: "0.4s" },
] as const;

function WorldMap({
  locations,
  activeLocationId,
  selectedLocationId,
  avatarPoint,
  isTraveling,
  onSelectLocation,
  onSelectEmptyTile,
}: WorldMapProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    origPanX: number;
    origPanY: number;
    moved: boolean;
  } | null>(null);

  const locationByTile = new Map<string, MapLocation>();
  for (const loc of locations) {
    locationByTile.set(`${loc.grid_x},${loc.grid_y}`, loc);
  }

  const trails = buildMapTrailSegments(locations);
  const sortedLocations = [...locations].sort(
    (a, b) => a.grid_x + a.grid_y - (b.grid_x + b.grid_y)
  );

  const activeLocation =
    locations.find((l) => l.id === activeLocationId) ?? null;

  const resolvedAvatarPoint: IsoPoint =
    avatarPoint ??
    (activeLocation
      ? gridToIso(activeLocation.grid_x, activeLocation.grid_y)
      : gridToIso(0, 0));

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest("button")) return;
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      origPanX: pan.x,
      origPanY: pan.y,
      moved: false,
    };
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    if (!drag || drag.pointerId !== e.pointerId) return;
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    if (Math.abs(dx) > 5 || Math.abs(dy) > 5) {
      drag.moved = true;
    }
    if (drag.moved) {
      setPan({
        x: Math.max(-180, Math.min(180, drag.origPanX + dx)),
        y: Math.max(-140, Math.min(140, drag.origPanY + dy)),
      });
    }
  }

  function handlePointerUp() {
    dragRef.current = null;
  }

  function resetCamera() {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  }

  const tiles: Array<{ gx: number; gy: number }> = [];
  for (let sum = 0; sum <= (MAP_GRID_SIZE - 1) * 2; sum++) {
    for (let gx = 0; gx < MAP_GRID_SIZE; gx++) {
      const gy = sum - gx;
      if (gy >= 0 && gy < MAP_GRID_SIZE) {
        tiles.push({ gx, gy });
      }
    }
  }

  return (
    <div className="relative bg-surface-container-lowest border-2 border-outline-variant/70 overflow-hidden shadow-[0_0_30px_rgba(16,11,29,0.8)]">
      {/* Stitch Dark World Pixel Corner Accents */}
      <div className="pointer-events-none absolute top-0 left-0 w-2 h-2 bg-primary z-30" />
      <div className="pointer-events-none absolute top-0 right-0 w-2 h-2 bg-primary z-30" />
      <div className="pointer-events-none absolute bottom-0 left-0 w-2 h-2 bg-primary z-30" />
      <div className="pointer-events-none absolute bottom-0 right-0 w-2 h-2 bg-primary z-30" />
      {/* Subtle CRT scanlines + radial clearing halo */}
      <div className="absolute inset-0 pointer-events-none opacity-25 bg-[linear-gradient(rgba(18,14,36,0)_50%,rgba(5,4,10,0.8)_50%)] bg-[length:100%_4px] z-10" />
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_62%_56%_at_50%_49%,rgba(93,230,255,0.11)_0%,rgba(45,39,59,0.22)_46%,rgba(16,11,29,0)_82%)]" />

      {/* Top HUD Overlay inside map */}
      <div className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 bg-surface-container-low/85 border-b border-outline-variant/50">
        <div className="flex items-center gap-2 text-[11px] font-space">
          <span className="text-secondary font-bold">SECTOR 8×8</span>
          <span className="text-outline-variant">·</span>
          <span className="text-on-surface-variant">
            {locations.length}{" "}
            {locations.length === 1 ? "localidad" : "localidades"}
          </span>
          {isTraveling && (
            <>
              <span className="text-outline-variant">·</span>
              <span className="text-primary font-bold">VIAJANDO...</span>
            </>
          )}
        </div>

        {/* Zoom / Reset controls */}
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Alejar mapa"
            onClick={() => setZoom((z) => Math.max(0.85, Number((z - 0.15).toFixed(2))))}
            className="min-h-[36px] min-w-[36px] px-2 bg-surface-container border border-outline-variant/60 text-on-surface hover:border-secondary font-space font-bold text-xs cursor-pointer"
          >
            −
          </button>
          <button
            type="button"
            aria-label="Restablecer vista del mapa"
            onClick={resetCamera}
            className="min-h-[36px] px-2.5 bg-surface-container border border-outline-variant/60 text-on-surface-variant hover:text-primary hover:border-primary font-space font-bold text-[10px] tracking-wider cursor-pointer"
          >
            {Math.round(zoom * 100)}%
          </button>
          <button
            type="button"
            aria-label="Acercar mapa"
            onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.15).toFixed(2))))}
            className="min-h-[36px] min-w-[36px] px-2 bg-surface-container border border-outline-variant/60 text-on-surface hover:border-secondary font-space font-bold text-xs cursor-pointer"
          >
            +
          </button>
        </div>
      </div>

      {/* Interactive Isometric SVG Stage */}
      <div
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        className="relative w-full h-[300px] sm:h-[430px] lg:h-[500px] touch-none select-none overflow-hidden cursor-grab active:cursor-grabbing"
      >
        <div
          className="w-full h-full flex items-center justify-center transition-transform duration-150 ease-out"
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
          }}
        >
          <svg
            viewBox={`0 0 ${MAP_VIEWBOX.width} ${MAP_VIEWBOX.height}`}
            className="w-full h-full max-w-[860px]"
            role="img"
            aria-label="Mapa isométrico de localidades reales"
          >
            <defs>
              <filter id="tile-glow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="3" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <radialGradient id="clearing-halo" cx="50%" cy="47%" r="52%">
                <stop offset="0%" stopColor="#2c2645" stopOpacity="0.85" />
                <stop offset="58%" stopColor="#1b172d" stopOpacity="0.65" />
                <stop offset="100%" stopColor="#100b1d" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Layer 1: Clearing ambient halo */}
            <ellipse
              cx={430}
              cy={228}
              rx={400}
              ry={210}
              fill="url(#clearing-halo)"
              pointerEvents="none"
            />

            {/* Layer 2: Background Forest (behind clearing) */}
            <WorldForest
              gridWidth={MAP_GRID_SIZE}
              gridHeight={MAP_GRID_SIZE}
              tileSize={FOREST_TILE_SIZE}
              projection={gridToIso}
              layer="background"
            />

            {/* Layer 3: Clearing Boundary Rim & 8x8 Isometric Grid Tiles */}
            <polygon
              points={CLEARING_RIM_POINTS}
              fill="#141122"
              stroke="#2a353b"
              strokeWidth={2.5}
              pointerEvents="none"
            />
            <g>
              {tiles.map(({ gx, gy }) => {
                const loc = locationByTile.get(`${gx},${gy}`);
                const isActive = Boolean(loc && loc.id === activeLocationId);
                const isSelected = Boolean(loc && loc.id === selectedLocationId);
                const checker = (gx + gy) % 2 === 0;
                const spec = loc
                  ? LOCATION_TYPE_SPECS[loc.location_type]
                  : null;

                return (
                  <polygon
                    key={`${gx}-${gy}`}
                    points={getIsoTilePolygon(gx, gy)}
                    fill={
                      isActive
                        ? "rgba(255, 226, 133, 0.24)"
                        : isSelected
                        ? "rgba(93, 230, 255, 0.2)"
                        : loc
                        ? "rgba(56, 50, 70, 0.9)"
                        : checker
                        ? "#1c162b"
                        : "#171225"
                    }
                    stroke={
                      isActive
                        ? "#ffe285"
                        : isSelected
                        ? "#5de6ff"
                        : loc
                        ? spec?.tileGlowColor ?? "#5de6ff"
                        : "#312947"
                    }
                    strokeWidth={isActive || isSelected ? 2 : loc ? 1.4 : 0.9}
                    onClick={() => {
                      if (loc) {
                        onSelectLocation(loc);
                      } else if (!isTraveling && onSelectEmptyTile) {
                        onSelectEmptyTile(gx, gy);
                      }
                    }}
                    className="cursor-pointer transition-colors"
                  />
                );
              })}
            </g>

            {/* Layer 4: Trails connecting discovered locations */}
            <g pointerEvents="none">
              {trails.map((seg) => (
                <line
                  key={seg.id}
                  x1={seg.from.x}
                  y1={seg.from.y}
                  x2={seg.to.x}
                  y2={seg.to.y}
                  stroke="#5de6ff"
                  strokeOpacity={0.42}
                  strokeWidth={2}
                  strokeDasharray="6 5"
                />
              ))}
            </g>

            {/* Layer 5: Isometric terrain bases under each location */}
            <g pointerEvents="none">
              {sortedLocations.map((loc) => {
                const pt = gridToIso(loc.grid_x, loc.grid_y);
                return (
                  <LocationBase
                    key={`base-${loc.id}`}
                    x={pt.x}
                    y={pt.y}
                    locationType={loc.location_type}
                  />
                );
              })}
            </g>

            {/* Layer 6: Location Sprites & Labels */}
            <g>
              {sortedLocations.map((loc) => {
                const pt = gridToIso(loc.grid_x, loc.grid_y);
                const isActive = loc.id === activeLocationId;
                const isSelected = loc.id === selectedLocationId;
                const spritePath = getLocationSpritePath(
                  loc.sprite_key,
                  loc.location_type
                );

                return (
                  <g
                    key={loc.id}
                    onClick={() => onSelectLocation(loc)}
                    className="cursor-pointer"
                  >
                    {(isActive || isSelected) && (
                      <ellipse
                        cx={pt.x}
                        cy={pt.y + 4}
                        rx={28}
                        ry={13}
                        fill="none"
                        stroke={isActive ? "#ffe285" : "#5de6ff"}
                        strokeWidth={2}
                        filter="url(#tile-glow)"
                      />
                    )}

                    <image
                      href={spritePath}
                      x={pt.x - 28}
                      y={pt.y - 46}
                      width={56}
                      height={56}
                      style={{ imageRendering: "pixelated" }}
                    />

                    {/* Location Label Pill */}
                    <g transform={`translate(${pt.x}, ${pt.y + 20})`}>
                      <rect
                        x={-Math.max(36, loc.name.length * 4.1 + 12)}
                        y={-9}
                        width={Math.max(72, loc.name.length * 8.2 + 24)}
                        height={18}
                        fill={isActive ? "#2d273b" : "#100b1d"}
                        fillOpacity={0.94}
                        stroke={
                          isActive
                            ? "#ffe285"
                            : isSelected
                            ? "#5de6ff"
                            : "#4c4635"
                        }
                        strokeWidth={1.2}
                      />
                      <text
                        x={0}
                        y={3.5}
                        textAnchor="middle"
                        fill={isActive ? "#ffe285" : "#e8def9"}
                        fontSize="10"
                        fontWeight="bold"
                        fontFamily="'Space Mono', monospace"
                      >
                        {loc.name}
                      </text>
                    </g>

                    {isActive && (
                      <g transform={`translate(${pt.x}, ${pt.y - 54})`}>
                        <rect
                          x={-36}
                          y={-9}
                          width={72}
                          height={15}
                          fill="#ffe285"
                        />
                        <text
                          x={0}
                          y={2}
                          textAnchor="middle"
                          fill="#3b2f00"
                          fontSize="8.5"
                          fontWeight="bold"
                          fontFamily="'Space Mono', monospace"
                        >
                          AQUÍ ESTÁS
                        </text>
                      </g>
                    )}
                  </g>
                );
              })}
            </g>

            {/* Layer 7: Player Avatar Token */}
            {(locations.length > 0 || activeLocationId) && (
              <g
                pointerEvents="none"
                transform={`translate(${resolvedAvatarPoint.x}, ${resolvedAvatarPoint.y})`}
              >
                <ellipse
                  cx={14}
                  cy={6}
                  rx={12}
                  ry={5.5}
                  fill="rgba(0,0,0,0.55)"
                />
                <image
                  href={AVATAR_SPRITE_PATH}
                  x={-2}
                  y={-28}
                  width={34}
                  height={34}
                  style={{ imageRendering: "pixelated" }}
                />
              </g>
            )}

            {/* Layer 8: Foreground Forest (partial edge occlusion for depth) */}
            <WorldForest
              gridWidth={MAP_GRID_SIZE}
              gridHeight={MAP_GRID_SIZE}
              tileSize={FOREST_TILE_SIZE}
              projection={gridToIso}
              layer="foreground"
            />

            {/* Layer 9: Subtle ambient Dark World stars/sparks */}
            <g className="motion-reduce:hidden opacity-75" pointerEvents="none">
              {AMBIENT_SPARKS.map((spark) => (
                <circle
                  key={spark.id}
                  cx={spark.x}
                  cy={spark.y}
                  r={spark.r}
                  fill={spark.color}
                  className="animate-pulse"
                  style={{ animationDelay: spark.delay }}
                />
              ))}
            </g>
          </svg>
        </div>
      </div>

      {/* Subtle footer hint */}
      <div className="px-3.5 py-2 bg-surface-container-low/90 border-t border-outline-variant/40 flex flex-wrap items-center justify-between gap-2 text-[10px] font-space text-on-surface-variant">
        <span>Tocá una localidad para inspeccionar o viajar · Tocá una loseta vacía para crear ahí</span>
        <span className="text-outline">Arrastrá para mover el mapa</span>
      </div>
    </div>
  );
}

export default WorldMap;

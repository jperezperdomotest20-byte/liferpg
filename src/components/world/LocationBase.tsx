import { memo } from "react";
import type { LocationType } from "../../utils/mapSelectors";

export type LocationBaseTone = "grass" | "earth" | "dark_earth";

interface LocationBaseProps {
  x: number;
  y: number;
  locationType: LocationType;
}

const BASE_PALETTE: Record<
  LocationBaseTone,
  {
    outerFill: string;
    outerStroke: string;
    innerFill: string;
    fleck: string;
  }
> = {
  grass: {
    outerFill: "#18332f",
    outerStroke: "#2b5c54",
    innerFill: "#20443e",
    fleck: "#3a7d70",
  },
  earth: {
    outerFill: "#2c211d",
    outerStroke: "#4d3a30",
    innerFill: "#3a2b25",
    fleck: "#634b3c",
  },
  dark_earth: {
    outerFill: "#231e30",
    outerStroke: "#403852",
    innerFill: "#2e273e",
    fleck: "#524869",
  },
};

function resolveLocationBaseTone(
  locationType: LocationType
): LocationBaseTone {
  switch (locationType) {
    case "parque":
      return "grass";
    case "hogar":
    case "cafeteria":
      return "earth";
    case "gimnasio":
    case "trabajo":
    case "custom":
    default:
      return "dark_earth";
  }
}

const LocationBase = memo(function LocationBase({
  x,
  y,
  locationType,
}: LocationBaseProps) {
  const tone = resolveLocationBaseTone(locationType);
  const palette = BASE_PALETTE[tone];

  return (
    <g pointerEvents="none" aria-hidden="true">
      {/* Sombra de contacto isométrica */}
      <ellipse
        cx={x}
        cy={y + 7}
        rx={33}
        ry={15}
        fill="rgba(5, 4, 10, 0.55)"
      />
      {/* Base principal de terreno */}
      <ellipse
        cx={x}
        cy={y + 5}
        rx={30}
        ry={13.5}
        fill={palette.outerFill}
        stroke={palette.outerStroke}
        strokeWidth={1.2}
      />
      {/* Terraza interior para anclar el edificio */}
      <ellipse
        cx={x}
        cy={y + 4.5}
        rx={21}
        ry={9}
        fill={palette.innerFill}
      />
      {/* Detalles pixelados sutiles de césped/tierra */}
      <rect x={x - 16} y={y + 3} width={3} height={2} fill={palette.fleck} />
      <rect x={x + 12} y={y + 6} width={3} height={2} fill={palette.fleck} />
      <rect x={x - 4} y={y + 9} width={4} height={1.5} fill={palette.fleck} />
    </g>
  );
});

export default LocationBase;

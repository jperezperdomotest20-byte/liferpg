import type { BuildId } from "../utils/trainingBuilds";

export function BuildPixelEmblem({
  buildId,
  className = "w-7 h-7",
}: {
  buildId: BuildId;
  className?: string;
}) {
  switch (buildId) {
    case "guerrero":
      return (
        <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={className} aria-hidden="true">
          <rect x="11" y="2" width="3" height="3" fill="#ffe285" />
          <rect x="9" y="4" width="3" height="3" fill="#e8def9" />
          <rect x="7" y="6" width="3" height="3" fill="#e8def9" />
          <rect x="5" y="8" width="3" height="3" fill="#cfc6af" />
          <rect x="3" y="7" width="2" height="2" fill="#ffb4ab" />
          <rect x="7" y="11" width="2" height="2" fill="#ffb4ab" />
          <rect x="4" y="9" width="3" height="3" fill="#e8c547" />
          <rect x="2" y="12" width="2" height="2" fill="#98907b" />
        </svg>
      );
    case "runner":
      return (
        <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={className} aria-hidden="true">
          <rect x="2" y="4" width="4" height="2" fill="#5de6ff" />
          <rect x="1" y="7" width="5" height="2" fill="#00cbe6" />
          <rect x="6" y="4" width="4" height="6" fill="#e8def9" />
          <rect x="8" y="8" width="6" height="3" fill="#5de6ff" />
          <rect x="5" y="11" width="10" height="2" fill="#ffe285" />
        </svg>
      );
    case "asesino":
      return (
        <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={className} aria-hidden="true">
          <rect x="3" y="2" width="2" height="7" fill="#e9dfff" />
          <rect x="2" y="9" width="4" height="2" fill="#cfbeff" />
          <rect x="3" y="11" width="2" height="3" fill="#98907b" />
          <rect x="11" y="2" width="2" height="7" fill="#e9dfff" />
          <rect x="10" y="9" width="4" height="2" fill="#cfbeff" />
          <rect x="11" y="11" width="2" height="3" fill="#98907b" />
        </svg>
      );
    case "monje":
      return (
        <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={className} aria-hidden="true">
          <rect x="7" y="2" width="2" height="4" fill="#ffe285" />
          <rect x="4" y="5" width="3" height="4" fill="#e8c547" />
          <rect x="9" y="5" width="3" height="4" fill="#e8c547" />
          <rect x="2" y="8" width="4" height="3" fill="#5de6ff" />
          <rect x="10" y="8" width="4" height="3" fill="#5de6ff" />
          <rect x="5" y="10" width="6" height="3" fill="#ffe285" />
        </svg>
      );
    case "paladin":
      return (
        <svg viewBox="0 0 16 16" fill="none" shapeRendering="crispEdges" className={className} aria-hidden="true">
          <rect x="3" y="2" width="10" height="2" fill="#ffe285" />
          <rect x="3" y="4" width="10" height="6" fill="#2d273b" />
          <rect x="7" y="4" width="2" height="8" fill="#ffe285" />
          <rect x="5" y="6" width="6" height="2" fill="#5de6ff" />
          <rect x="4" y="10" width="8" height="2" fill="#e8c547" />
          <rect x="6" y="12" width="4" height="2" fill="#e8c547" />
        </svg>
      );
  }
}

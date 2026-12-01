import type { TabId, ReservedWorldRouteId } from "../context/navigationStore";
import type { CombatLocationType } from "./combat/types";

export type WorldSiteId = ReservedWorldRouteId;

export type WorldSiteCategory = CombatLocationType | "banco" | "mercado" | "gremio";

export interface WorldSiteCatalogEntry {
  id: WorldSiteId;
  name: string;
  type: WorldSiteCategory;
  sprite_key: string;
  groupedTabs: readonly TabId[];
  nivel2Summary: string;
  status: "pendiente Nivel 2";
}

/**
 * Catálogo puro de sitios físicos del mundo reservados para Nivel 2.
 * No contiene lógica de UI ni rutas activas en Nivel 1.
 */
export const WORLD_SITES_CATALOG: readonly WorldSiteCatalogEntry[] = [
  {
    id: "hogar",
    name: "Hogar",
    type: "hogar",
    sprite_key: "loc-hogar",
    groupedTabs: ["inventario"],
    nivel2Summary:
      "Almacén (inventario no diario), mini actividades cozy y ajustes del hogar",
    status: "pendiente Nivel 2",
  },
  {
    id: "banco",
    name: "Banco",
    type: "banco",
    sprite_key: "loc-trabajo",
    groupedTabs: ["contable"],
    nivel2Summary:
      "Contabilidad avanzada, cofres, deudas e historial completo",
    status: "pendiente Nivel 2",
  },
  {
    id: "mercado",
    name: "Mercado",
    type: "mercado",
    sprite_key: "loc-cafeteria",
    groupedTabs: ["tienda"],
    nivel2Summary: "Tienda del Aventurero y canje de recompensas",
    status: "pendiente Nivel 2",
  },
  {
    id: "gremio",
    name: "Gremio",
    type: "gremio",
    sprite_key: "loc-trabajo",
    groupedTabs: ["misiones"],
    nivel2Summary: "Tablón de misiones del gremio (combate) y contratos aceptados",
    status: "pendiente Nivel 2",
  },
  {
    id: "gimnasio",
    name: "Gimnasio",
    type: "gimnasio",
    sprite_key: "loc-gimnasio",
    groupedTabs: ["entrenamiento"],
    nivel2Summary: "Entrenamiento con equipo y marcas personales",
    status: "pendiente Nivel 2",
  },
  {
    id: "parque",
    name: "Parque",
    type: "parque",
    sprite_key: "loc-parque",
    groupedTabs: ["entrenamiento"],
    nivel2Summary: "Entrenamiento cero equipo y aire libre",
    status: "pendiente Nivel 2",
  },
  {
    id: "trabajo",
    name: "Trabajo",
    type: "trabajo",
    sprite_key: "loc-trabajo",
    groupedTabs: [],
    nivel2Summary: "Por definir en Nivel 2",
    status: "pendiente Nivel 2",
  },
  {
    id: "cafeteria",
    name: "Cafetería",
    type: "cafeteria",
    sprite_key: "loc-cafeteria",
    groupedTabs: [],
    nivel2Summary: "Por definir en Nivel 2",
    status: "pendiente Nivel 2",
  },
] as const;

export function getWorldSiteById(
  siteId: WorldSiteId
): WorldSiteCatalogEntry | undefined {
  return WORLD_SITES_CATALOG.find((site) => site.id === siteId);
}

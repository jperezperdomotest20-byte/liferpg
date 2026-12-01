import { useEffect, useRef, useState } from "react";
import { useNavigation } from "../context/navigationStore";
import { useRegisterModalOverlay } from "../context/uiOverlayStore";
import type { UsageMode } from "../context/usageModeStore";
import { useWorldContext } from "../context/worldLogStore";
import type {
  CombatViewModel,
  GuildMissionRecord,
  VitalityPenaltySummary,
} from "../utils/combat/types";
import {
  computeTravelDurationMs,
  interpolateIsoPosition,
  MAP_GRID_SIZE,
  type IsoPoint,
} from "../utils/mapGeometry";
import {
  DEFAULT_ONBOARDING_LOCATIONS,
  findFirstFreeTile,
  getLocationSpritePath,
  isTileOccupied,
  LOCATION_SPRITE_OPTIONS,
  LOCATION_TYPE_SPECS,
  LOCATION_TYPES_ORDER,
  type LocationType,
  type MapLocation,
  type OnboardingPresetLocation,
} from "../utils/mapSelectors";
import {
  buildLocationCreatedLogInput,
  buildTravelLogInput,
} from "../utils/worldLog";
import { getLocationVoiceLines } from "../utils/worldVoice";
import { WORLD_SITES_CATALOG } from "../utils/worldSites";
import GuildBoardModal from "./GuildBoardModal";
import WorldDialogueBox from "./WorldDialogueBox";
import WorldLogModal from "./WorldLogModal";
import WorldMap from "./WorldMap";

interface MapaViewProps {
  userId: string;
  usageMode?: UsageMode;
  guildMissionsLoading: boolean;
  availableGuildMissions: readonly GuildMissionRecord[];
  acceptedGuildMissions: readonly GuildMissionRecord[];
  vitalitySummary: VitalityPenaltySummary;
  preparedCombatSummary: CombatViewModel | null;
  combatActionError: string | null;
  onAcceptGuildMission: (missionId: string) => Promise<{ error: string | null }>;
  onAbandonStagedEncounter: () => Promise<unknown>;
}

interface LocationFormState {
  mode: "create" | "edit";
  editId?: string;
  name: string;
  location_type: LocationType;
  sprite_key: string;
  grid_x: number;
  grid_y: number;
  description: string;
}

function prefersReducedMotion(): boolean {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return false;
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function MapaView({
  userId,
  usageMode = "gestion",
  guildMissionsLoading,
  availableGuildMissions,
  acceptedGuildMissions,
  vitalitySummary,
  preparedCombatSummary,
  combatActionError,
  onAcceptGuildMission,
  onAbandonStagedEncounter,
}: MapaViewProps) {
  const {
    logEntries,
    logLoading,
    logWorldEvent,
    locations,
    locationsLoading,
    locationsError,
    worldState,
    worldStateLoading,
    activeLocation,
    addLocation,
    addOnboardingLocations,
    updateLocation,
    softDeleteLocation,
    incrementLocationVisit,
    setCurrentLocation,
    markOnboardingCompleted,
    clearDeletedLocation,
  } = useWorldContext();

  const [selectedLocationId, setSelectedLocationId] = useState<string | null>(
    () => activeLocation?.id ?? locations[0]?.id ?? null
  );
  const [formState, setFormState] = useState<LocationFormState | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [savingForm, setSavingForm] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [isTraveling, setIsTraveling] = useState(false);
  const [travelAvatarPoint, setTravelAvatarPoint] = useState<IsoPoint | null>(
    null
  );

  const [dialogueState, setDialogueState] = useState<{
    speaker: string;
    lines: string[];
  } | null>(null);

  const { navParams, clearNavParams } = useNavigation();
  const [worldLogOpen, setWorldLogOpen] = useState(false);
  const [guildBoardOpen, setGuildBoardOpen] = useState(() =>
    Boolean(navParams?.openGuildBoard)
  );
  const [selectedPresetKeys, setSelectedPresetKeys] = useState<string[]>(() =>
    DEFAULT_ONBOARDING_LOCATIONS.map((p) => p.key)
  );
  const [creatingOnboarding, setCreatingOnboarding] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [inlineVoiceIndex, setInlineVoiceIndex] = useState(0);
  const [abandoningContract, setAbandoningContract] = useState(false);

  useRegisterModalOverlay(formState !== null);

  useEffect(() => {
    if (navParams?.openGuildBoard) {
      clearNavParams();
    }
  }, [navParams, clearNavParams]);

  const rafRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (rafRef.current !== null) {
        cancelAnimationFrame(rafRef.current);
      }
    };
  }, []);

  const effectiveSelectedLocation: MapLocation | null =
    locations.find((l) => l.id === selectedLocationId) ??
    activeLocation ??
    locations[0] ??
    null;

  const showOnboardingWizard =
    !locationsLoading &&
    !worldStateLoading &&
    locations.length === 0 &&
    !worldState.onboarding_completed;

  const showEmptyState =
    !locationsLoading &&
    !worldStateLoading &&
    locations.length === 0 &&
    worldState.onboarding_completed;

  function openCreateModal(presetTile?: { gx: number; gy: number }) {
    const free =
      presetTile !== undefined
        ? { grid_x: presetTile.gx, grid_y: presetTile.gy }
        : findFirstFreeTile(locations) ?? { grid_x: 0, grid_y: 0 };
    setFormError(null);
    setFormState({
      mode: "create",
      name: "",
      location_type: "hogar",
      sprite_key: LOCATION_TYPE_SPECS.hogar.defaultSpriteKey,
      grid_x: free.grid_x,
      grid_y: free.grid_y,
      description: "",
    });
  }

  function openEditModal(loc: MapLocation) {
    setFormError(null);
    setFormState({
      mode: "edit",
      editId: loc.id,
      name: loc.name,
      location_type: loc.location_type,
      sprite_key: loc.sprite_key,
      grid_x: loc.grid_x,
      grid_y: loc.grid_y,
      description: loc.description ?? "",
    });
  }

  async function handleSaveForm(e: React.FormEvent) {
    e.preventDefault();
    if (!formState || savingForm) return;
    setFormError(null);
    setSavingForm(true);

    if (formState.mode === "create") {
      const res = await addLocation({
        name: formState.name,
        location_type: formState.location_type,
        sprite_key: formState.sprite_key,
        grid_x: formState.grid_x,
        grid_y: formState.grid_y,
        description: formState.description,
      });
      setSavingForm(false);
      if (res.error || !res.location) {
        setFormError(res.error ?? "No se pudo crear la localidad.");
        return;
      }

      const created = res.location;
      const spec = LOCATION_TYPE_SPECS[created.location_type];
      void logWorldEvent(
        buildLocationCreatedLogInput({
          locationId: created.id,
          locationName: created.name,
          locationTypeLabel: spec.label,
        })
      );

      if (!activeLocation) {
        await setCurrentLocation(created, true);
        await incrementLocationVisit(created.id);
      } else if (!worldState.onboarding_completed) {
        await markOnboardingCompleted();
      }

      setSelectedLocationId(created.id);
      setFormState(null);
      setStatusMessage(`Localidad "${created.name}" añadida al mapa.`);
      return;
    }

    // edit mode
    if (!formState.editId) {
      setSavingForm(false);
      return;
    }
    const res = await updateLocation(formState.editId, {
      name: formState.name,
      location_type: formState.location_type,
      sprite_key: formState.sprite_key,
      grid_x: formState.grid_x,
      grid_y: formState.grid_y,
      description: formState.description,
    });
    setSavingForm(false);
    if (res.error || !res.location) {
      setFormError(res.error ?? "No se pudo actualizar la localidad.");
      return;
    }
    if (activeLocation?.id === res.location.id) {
      await setCurrentLocation(res.location);
    }
    setSelectedLocationId(res.location.id);
    setFormState(null);
    setStatusMessage(`Localidad "${res.location.name}" actualizada.`);
  }

  async function handleConfirmOnboarding() {
    const chosen: OnboardingPresetLocation[] = DEFAULT_ONBOARDING_LOCATIONS.filter(
      (p) => selectedPresetKeys.includes(p.key)
    );
    if (chosen.length === 0) {
      await markOnboardingCompleted();
      return;
    }

    setCreatingOnboarding(true);
    const res = await addOnboardingLocations(chosen);
    setCreatingOnboarding(false);

    if (res.error) {
      setStatusMessage(res.error);
      return;
    }

    const first = res.locations[0] ?? null;
    if (first) {
      await setCurrentLocation(first, true);
      await incrementLocationVisit(first.id);
      setSelectedLocationId(first.id);
      void logWorldEvent(
        buildLocationCreatedLogInput({
          locationId: first.id,
          locationName: res.locations.map((l) => l.name).join(", "),
          locationTypeLabel: "Mapa inicial",
        })
      );
      setDialogueState({
        speaker: first.name.toUpperCase(),
        lines: getLocationVoiceLines({
          name: first.name,
          locationType: first.location_type,
          trigger: "arrival",
          visitsCount: 0,
        }),
      });
    } else {
      await markOnboardingCompleted();
    }
  }

  async function handleTravelTo(target: MapLocation) {
    if (isTraveling || target.id === activeLocation?.id) return;

    const fromCoord = activeLocation
      ? { grid_x: activeLocation.grid_x, grid_y: activeLocation.grid_y }
      : { grid_x: worldState.avatar_grid_x, grid_y: worldState.avatar_grid_y };
    const toCoord = { grid_x: target.grid_x, grid_y: target.grid_y };
    const durationMs = computeTravelDurationMs(
      fromCoord,
      toCoord,
      prefersReducedMotion()
    );

    setIsTraveling(true);
    setSelectedLocationId(target.id);
    setConfirmDeleteId(null);

    if (durationMs > 0) {
      await new Promise<void>((resolve) => {
        const start = performance.now();
        function step(now: number) {
          const t = Math.min(1, (now - start) / durationMs);
          setTravelAvatarPoint(interpolateIsoPosition(fromCoord, toCoord, t));
          if (t < 1) {
            rafRef.current = requestAnimationFrame(step);
          } else {
            resolve();
          }
        }
        rafRef.current = requestAnimationFrame(step);
      });
    }

    const previousName = activeLocation?.name ?? null;
    await setCurrentLocation(target, true);
    const visited = await incrementLocationVisit(target.id);
    await logWorldEvent(
      buildTravelLogInput({
        fromName: previousName,
        toName: target.name,
        locationId: target.id,
      })
    );

    setTravelAvatarPoint(null);
    setIsTraveling(false);
    setDialogueState({
      speaker: target.name.toUpperCase(),
      lines: getLocationVoiceLines({
        name: target.name,
        locationType: target.location_type,
        trigger: "arrival",
        visitsCount: visited?.visits_count ?? target.visits_count,
      }),
    });
  }

  async function handleSoftDelete(loc: MapLocation) {
    setDeleting(true);
    const res = await softDeleteLocation(loc.id);
    if (!res.error) {
      const remaining = locations.filter((l) => l.id !== loc.id);
      const fallback = remaining[0] ?? null;
      await clearDeletedLocation(loc.id, fallback);
      setSelectedLocationId(fallback?.id ?? null);
      setStatusMessage(`Localidad "${loc.name}" archivada del mapa.`);
    }
    setConfirmDeleteId(null);
    setDeleting(false);
  }

  const selectedSpec = effectiveSelectedLocation
    ? LOCATION_TYPE_SPECS[effectiveSelectedLocation.location_type]
    : null;

  const voiceSourceLocation = effectiveSelectedLocation ?? activeLocation;
  const inlineVoiceLines = voiceSourceLocation
    ? getLocationVoiceLines({
        name: voiceSourceLocation.name,
        locationType: voiceSourceLocation.location_type,
        trigger: "inspect",
        visitsCount: voiceSourceLocation.visits_count,
      })
    : [
        "* El mapa aguarda tu primera coordenada. Elegí una loseta o anclá un lugar real.",
        "* Cada viaje actualiza tu contexto de entreno, misiones y bitácora del mundo.",
      ];
  const activeVoiceLine =
    inlineVoiceLines[inlineVoiceIndex % inlineVoiceLines.length] ??
    inlineVoiceLines[0];

  const vitalityRatio =
    vitalitySummary.maxVitality > 0
      ? Math.max(
          0,
          Math.min(1, vitalitySummary.currentVitality / vitalitySummary.maxVitality)
        )
      : 0;
  const filledVitalityBlocks = Math.round(vitalityRatio * 10);
  const hasStagedEncounter =
    preparedCombatSummary !== null && preparedCombatSummary.status !== "resolved";

  async function handleAbandonFromCard() {
    if (abandoningContract) return;
    setAbandoningContract(true);
    await onAbandonStagedEncounter();
    setAbandoningContract(false);
  }

  return (
    <div className="flex flex-col gap-4 sm:gap-5">
      {/* Control Strip (Desktop single bar + Mobile 2-col ergonomics) */}
      <section className="bg-surface-container-low border border-outline-variant/60 p-3 sm:p-4 shadow-xl flex flex-col gap-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 min-w-0">
            <span className="material-symbols-outlined text-secondary text-[19px] shrink-0">
              near_me
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-space font-bold text-sm sm:text-base text-primary tracking-wide">
                  {usageMode === "aventura"
                    ? "MAPA DE AVENTURA"
                    : "MAPA VIVO DEL MUNDO"}
                </h2>
                {activeLocation && (
                  <span className="font-space font-bold text-[10px] tracking-widest text-secondary">
                    · {activeLocation.name.toUpperCase()}
                  </span>
                )}
              </div>
              <p className="font-geist text-xs text-on-surface-variant truncate mt-0.5">
                {activeLocation
                  ? `Posición actual en ${activeLocation.name} (${LOCATION_TYPE_SPECS[activeLocation.location_type].label}).`
                  : "Creá tus localidades reales para adaptar misiones, entreno y bitácora."}
              </p>
            </div>
          </div>

          {/* Desktop Action Strip */}
          <div className="hidden sm:flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setGuildBoardOpen(true)}
              className="min-h-[44px] px-3.5 py-2 bg-surface-container border border-primary/70 text-primary hover:bg-primary hover:text-on-primary font-space font-bold text-xs tracking-wider flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">
                swords
              </span>
              <span>TABLÓN GREMIO ({availableGuildMissions.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setWorldLogOpen(true)}
              className="min-h-[44px] px-3.5 py-2 bg-surface-container border border-secondary/60 text-secondary hover:bg-secondary hover:text-on-secondary font-space font-bold text-xs tracking-wider flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">
                menu_book
              </span>
              <span>BITÁCORA ({logEntries.length})</span>
            </button>

            <button
              type="button"
              onClick={() => openCreateModal()}
              className="min-h-[44px] px-3.5 py-2 bg-primary text-on-primary font-space font-bold text-xs tracking-wider flex items-center gap-1.5 hover:brightness-110 transition-all whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">
                add_location_alt
              </span>
              <span>+ LOCALIDAD</span>
            </button>
          </div>
        </div>

        {/* Mobile Quick World Actions Strip (min 44px touch targets) */}
        <div className="grid grid-cols-2 gap-2 sm:hidden">
          <button
            type="button"
            onClick={() => setGuildBoardOpen(true)}
            className="min-h-[44px] px-3 py-2 bg-surface-container border border-primary/70 text-primary active:translate-y-0.5 font-space font-bold text-[11px] tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[17px]">swords</span>
            <span>GREMIO ({availableGuildMissions.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setWorldLogOpen(true)}
            className="min-h-[44px] px-3 py-2 bg-surface-container border border-secondary/60 text-secondary active:translate-y-0.5 font-space font-bold text-[11px] tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[17px]">
              menu_book
            </span>
            <span>BITÁCORA ({logEntries.length})</span>
          </button>

          <button
            type="button"
            onClick={() => openCreateModal()}
            className="col-span-2 min-h-[44px] px-3 py-2 bg-primary text-on-primary active:translate-y-0.5 font-space font-bold text-[11px] tracking-wider flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-[17px]">
              add_location_alt
            </span>
            <span>+ NUEVA LOCALIDAD</span>
          </button>
        </div>
      </section>

      {locationsError && (
        <div className="bg-error-container/70 border border-error px-3.5 py-2.5 text-on-error-container text-xs font-space">
          ⚠ {locationsError}
        </div>
      )}

      {statusMessage && (
        <div className="bg-surface-container border border-secondary/60 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-space text-secondary">
          <span>✦ {statusMessage}</span>
          <button
            type="button"
            onClick={() => setStatusMessage(null)}
            className="text-outline hover:text-on-surface cursor-pointer px-1"
            aria-label="Ocultar aviso"
          >
            ✕
          </button>
        </div>
      )}

      {/* Optional Skippable Onboarding Wizard */}
      {showOnboardingWizard && (
        <section className="bg-surface-container-low border-2 border-secondary/70 p-4 lg:p-6 shadow-xl flex flex-col gap-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-outline-variant/40">
            <div>
              <span className="font-space font-bold text-[10px] tracking-widest text-secondary uppercase">
                ASISTENTE OPCIONAL DE MAPA INICIAL
              </span>
              <h3 className="font-space font-bold text-base text-primary mt-0.5">
                ¿Querés empezar con 3 localidades base?
              </h3>
            </div>
            <button
              type="button"
              onClick={() => {
                void markOnboardingCompleted();
              }}
              className="self-start sm:self-auto min-h-[44px] px-3 py-1.5 bg-surface-container border border-outline-variant/60 text-on-surface-variant hover:text-on-surface font-space font-bold text-[11px] tracking-wider cursor-pointer"
            >
              SALTAR POR AHORA
            </button>
          </div>

          <p className="font-geist text-xs sm:text-sm text-on-surface-variant">
            Elegí qué lugares reales querés anclar de entrada en la grilla 8×8. Después podés moverlos, renombrarlos o sumar los tuyos.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {DEFAULT_ONBOARDING_LOCATIONS.map((preset) => {
              const checked = selectedPresetKeys.includes(preset.key);
              const spec = LOCATION_TYPE_SPECS[preset.location_type];
              return (
                <button
                  key={preset.key}
                  type="button"
                  onClick={() =>
                    setSelectedPresetKeys((prev) =>
                      prev.includes(preset.key)
                        ? prev.filter((k) => k !== preset.key)
                        : [...prev, preset.key]
                    )
                  }
                  className={`text-left p-3.5 border transition-colors cursor-pointer flex items-start gap-3 ${
                    checked
                      ? "bg-surface-container-high border-primary"
                      : "bg-surface-container border-outline-variant/40 opacity-70"
                  }`}
                >
                  <img
                    src={getLocationSpritePath(preset.sprite_key, preset.location_type)}
                    alt={preset.name}
                    className="w-12 h-12 shrink-0"
                    style={{ imageRendering: "pixelated" }}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-space font-bold text-sm text-primary">
                        {preset.name}
                      </span>
                      <span className="font-space text-[10px] text-secondary tabular-nums">
                        ({preset.grid_x},{preset.grid_y})
                      </span>
                    </div>
                    <p className="font-space text-[10px] text-outline mt-0.5">
                      {spec.shortTag} · {checked ? "INCLUIDA" : "OMITIDA"}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              disabled={creatingOnboarding}
              onClick={() => {
                void handleConfirmOnboarding();
              }}
              className="min-h-[44px] px-5 py-2.5 bg-primary text-on-primary font-space font-bold text-xs tracking-wider hover:brightness-110 disabled:opacity-60 cursor-pointer"
            >
              {creatingOnboarding
                ? "CARTOGRAFIANDO..."
                : `CREAR MAPA INICIAL (${selectedPresetKeys.length})`}
            </button>
          </div>
        </section>
      )}

      {/* Empty State after skipping onboarding */}
      {showEmptyState && (
        <section className="bg-surface-container-low border border-outline-variant/60 p-6 text-center flex flex-col items-center gap-3">
          <img
            src="/locations/loc-hogar.png"
            alt="Sin localidades"
            className="w-16 h-16 opacity-85"
            style={{ imageRendering: "pixelated" }}
          />
          <h3 className="font-space font-bold text-base text-primary">
            TU MAPA ESTÁ LISTO PARA CARTOGRAFIAR
          </h3>
          <p className="font-geist text-xs sm:text-sm text-on-surface-variant max-w-md">
            Todavía no creaste ninguna localidad real. Podés anclar tu Hogar, Gimnasio, Parque o cualquier lugar que frecuentes.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-2.5 mt-1">
            <button
              type="button"
              onClick={() => openCreateModal()}
              className="min-h-[44px] px-5 py-2.5 bg-primary text-on-primary font-space font-bold text-xs tracking-wider hover:brightness-110 cursor-pointer"
            >
              CREAR MI PRIMERA LOCALIDAD
            </button>
            <button
              type="button"
              onClick={() => {
                void handleConfirmOnboarding();
              }}
              className="min-h-[44px] px-4 py-2.5 bg-surface-container border border-secondary/60 text-secondary hover:bg-secondary hover:text-on-secondary font-space font-bold text-xs tracking-wider cursor-pointer"
            >
              USAR 3 BASE (HOGAR, GYM, PARQUE)
            </button>
          </div>
        </section>
      )}

      {/* Main Map (7 cols) + Stitch Contextual Aside (5 cols) */}
      {locations.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-7">
            <WorldMap
              locations={locations}
              activeLocationId={activeLocation?.id ?? null}
              selectedLocationId={effectiveSelectedLocation?.id ?? null}
              avatarPoint={travelAvatarPoint}
              isTraveling={isTraveling}
              onSelectLocation={(loc) => {
                setSelectedLocationId(loc.id);
                setConfirmDeleteId(null);
                setInlineVoiceIndex(0);
              }}
              onSelectEmptyTile={(gx, gy) => openCreateModal({ gx, gy })}
            />
          </div>

          <aside className="lg:col-span-5 flex flex-col gap-4">
            {/* Tarjeta 1: INSPECTOR DE MAPA */}
            {effectiveSelectedLocation && selectedSpec && (
              <section className="bg-surface-container-low border border-outline-variant/70 p-4 shadow-xl flex flex-col gap-3.5">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant/40">
                  <span className="px-2 py-0.5 bg-primary text-on-primary font-space font-bold text-[10px] tracking-widest">
                    INSPECTOR DE MAPA
                  </span>
                  <span className="font-space font-bold text-[10px] text-primary tracking-wider tabular-nums">
                    [{effectiveSelectedLocation.grid_x},{" "}
                    {effectiveSelectedLocation.grid_y}] ·{" "}
                    {effectiveSelectedLocation.visits_count}{" "}
                    {effectiveSelectedLocation.visits_count === 1
                      ? "VISITA"
                      : "VISITAS"}
                  </span>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-14 h-14 sm:w-16 sm:h-16 bg-surface-container-lowest border border-outline-variant/50 flex items-center justify-center shrink-0 relative">
                    <img
                      src={getLocationSpritePath(
                        effectiveSelectedLocation.sprite_key,
                        effectiveSelectedLocation.location_type
                      )}
                      alt={effectiveSelectedLocation.name}
                      className="w-11 h-11 sm:w-12 sm:h-12"
                      style={{ imageRendering: "pixelated" }}
                    />
                    <div className="absolute -top-1 -right-1 w-2 h-2 bg-primary" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-space font-bold text-base text-primary leading-tight truncate">
                      {effectiveSelectedLocation.name}
                    </h3>
                    <div className="flex flex-wrap items-center gap-2 mt-1 font-space text-[10px]">
                      <span
                        className={`px-1.5 py-0.5 bg-surface-container-highest font-bold ${selectedSpec.accentText}`}
                      >
                        {selectedSpec.shortTag}
                      </span>
                      <span className="text-secondary font-bold">
                        {effectiveSelectedLocation.id === activeLocation?.id
                          ? "★ POSICIÓN ACTUAL"
                          : "DESTINO DISPONIBLE"}
                      </span>
                    </div>
                  </div>
                </div>

                <p className="font-geist text-xs text-on-surface-variant leading-relaxed">
                  {effectiveSelectedLocation.description ||
                    selectedSpec.defaultDescription}
                </p>

                <div className="flex flex-col gap-2">
                  <button
                    type="button"
                    disabled={
                      isTraveling ||
                      effectiveSelectedLocation.id === activeLocation?.id
                    }
                    onClick={() => {
                      void handleTravelTo(effectiveSelectedLocation);
                    }}
                    className={`min-h-[44px] w-full px-4 py-2.5 font-space font-bold text-xs tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
                      effectiveSelectedLocation.id === activeLocation?.id
                        ? "bg-surface-container border border-primary/40 text-primary opacity-85 cursor-default"
                        : "bg-primary text-on-primary hover:brightness-110 disabled:opacity-60"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      directions_walk
                    </span>
                    <span>
                      {effectiveSelectedLocation.id === activeLocation?.id
                        ? "YA ESTÁS AQUÍ"
                        : isTraveling
                        ? "VIAJANDO..."
                        : `VIAJAR A ${effectiveSelectedLocation.name.toUpperCase()}`}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() =>
                      setDialogueState({
                        speaker: effectiveSelectedLocation.name.toUpperCase(),
                        lines: getLocationVoiceLines({
                          name: effectiveSelectedLocation.name,
                          locationType: effectiveSelectedLocation.location_type,
                          trigger: "inspect",
                          visitsCount: effectiveSelectedLocation.visits_count,
                        }),
                      })
                    }
                    className="min-h-[44px] w-full px-3 py-2 bg-surface-container border border-secondary/60 text-secondary hover:bg-secondary hover:text-on-secondary font-space font-bold text-xs tracking-wider transition-colors cursor-pointer"
                  >
                    ✦ ESCUCHAR AL MUNDO
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(effectiveSelectedLocation)}
                      className="min-h-[44px] px-3 py-2 bg-surface-container border border-outline-variant/60 text-on-surface hover:border-primary hover:text-primary font-space font-bold text-[11px] tracking-wider cursor-pointer"
                    >
                      EDITAR
                    </button>

                    {confirmDeleteId === effectiveSelectedLocation.id ? (
                      <button
                        type="button"
                        disabled={deleting}
                        onClick={() => {
                          void handleSoftDelete(effectiveSelectedLocation);
                        }}
                        className="min-h-[44px] px-3 py-2 bg-error text-on-error font-space font-bold text-[11px] tracking-wider cursor-pointer"
                      >
                        {deleting ? "..." : "CONFIRMAR"}
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          setConfirmDeleteId(effectiveSelectedLocation.id)
                        }
                        className="min-h-[44px] px-3 py-2 bg-surface-container border border-error/50 text-error hover:bg-error hover:text-on-error font-space font-bold text-[11px] tracking-wider transition-colors cursor-pointer"
                      >
                        ARCHIVAR
                      </button>
                    )}
                  </div>
                </div>
              </section>
            )}

            {/* Tarjeta 2: VITALIDAD SEMANAL Y CONTRATO ACTIVO */}
            <section className="bg-surface-container-low border border-outline-variant/60 p-4 shadow-md flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <span className="font-space font-bold text-xs text-on-surface tracking-wider">
                  VITALIDAD SEMANAL
                </span>
                <span
                  className={`font-space font-bold text-xs tracking-wider tabular-nums ${
                    vitalitySummary.canFight ? "text-secondary" : "text-error"
                  }`}
                >
                  {vitalitySummary.currentVitality} / {vitalitySummary.maxVitality}{" "}
                  VIT
                </span>
              </div>

              {/* Segmented 10-block vitality gauge */}
              <div
                className="grid grid-cols-10 gap-1 w-full"
                aria-label={`Vitalidad ${vitalitySummary.currentVitality} de ${vitalitySummary.maxVitality}`}
              >
                {Array.from({ length: 10 }).map((_, idx) => {
                  const activeBlock = idx < filledVitalityBlocks;
                  return (
                    <div
                      key={idx}
                      className={`h-2.5 transition-colors ${
                        activeBlock
                          ? vitalitySummary.canFight
                            ? "bg-secondary"
                            : "bg-error"
                          : "bg-surface-container-highest"
                      }`}
                    />
                  );
                })}
              </div>

              {!vitalitySummary.canFight && vitalitySummary.blockReason && (
                <p className="font-geist text-[11px] text-error">
                  {vitalitySummary.blockReason}
                </p>
              )}

              {hasStagedEncounter && preparedCombatSummary ? (
                <div className="bg-surface-container-lowest border border-secondary/40 p-3 flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-1.5 py-0.5 bg-surface-container-high text-secondary font-space font-bold text-[10px] tracking-wider">
                      CONTRATO ACTIVO · RANGO {preparedCombatSummary.rank}
                    </span>
                    <span className="font-space text-[10px] text-primary tabular-nums">
                      HP {preparedCombatSummary.encounterCurrentHp}/
                      {preparedCombatSummary.encounterMaxHp}
                    </span>
                  </div>
                  <div className="min-w-0">
                    <h4 className="font-space font-bold text-sm text-on-surface truncate">
                      {preparedCombatSummary.monsterName}
                    </h4>
                    <p className="font-geist text-[11px] text-on-surface-variant truncate">
                      {preparedCombatSummary.monsterTitle} ·{" "}
                      {preparedCombatSummary.remainingUnits}/
                      {preparedCombatSummary.totalUnits} enemigos
                    </p>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-1">
                    <button
                      type="button"
                      disabled={abandoningContract}
                      onClick={() => {
                        void handleAbandonFromCard();
                      }}
                      className="min-h-[36px] px-2.5 py-1 bg-surface-container border border-error/50 text-error hover:bg-error hover:text-on-error font-space font-bold text-[10px] tracking-wider cursor-pointer disabled:opacity-60"
                    >
                      {abandoningContract ? "..." : "ABANDONAR"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setGuildBoardOpen(true)}
                      className="min-h-[36px] px-3 py-1 bg-surface-container border border-secondary/60 text-secondary hover:bg-secondary hover:text-on-secondary font-space font-bold text-[10px] tracking-wider cursor-pointer"
                    >
                      VER EN TABLÓN →
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-surface-container-lowest border border-outline-variant/40 p-3 flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <span className="block font-space font-bold text-[10px] text-on-surface-variant">
                      GREMIO DISPONIBLE ({availableGuildMissions.length})
                    </span>
                    <span className="block font-geist text-[11px] text-outline truncate">
                      Sin encuentro preparado ahora
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setGuildBoardOpen(true)}
                    className="min-h-[36px] px-2.5 py-1 bg-surface-container border border-primary/60 text-primary hover:bg-primary hover:text-on-primary font-space font-bold text-[10px] tracking-wider whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    ABRIR TABLÓN
                  </button>
                </div>
              )}
            </section>

            {/* Tarjeta 3: DARK WORLD DIALOGUE BOX INLINE (Undertale / Deltarune) */}
            <button
              type="button"
              onClick={() => setInlineVoiceIndex((prev) => prev + 1)}
              className="w-full text-left bg-surface-container-lowest p-4 relative shadow-xl min-h-[116px] flex flex-col justify-between cursor-pointer select-none"
              title="Clic para leer otra voz del mundo"
            >
              <div className="pointer-events-none absolute inset-0 border-2 border-surface-container-highest" />
              <div className="pointer-events-none absolute inset-1 border border-primary/80" />

              <div className="relative z-10 flex items-start gap-2.5 w-full">
                <span
                  className="material-symbols-outlined text-[16px] text-error shrink-0 mt-0.5 animate-pulse"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  favorite
                </span>
                <p className="font-space text-xs text-on-surface leading-relaxed">
                  {activeVoiceLine}
                </p>
              </div>

              <div className="relative z-10 flex items-center justify-between gap-2 pt-2 w-full">
                <span className="font-space text-[9px] text-outline tracking-wider uppercase truncate">
                  {voiceSourceLocation
                    ? `ECO · ${voiceSourceLocation.name.toUpperCase()}`
                    : "VOZ DEL DARK WORLD"}
                </span>
                <span className="font-space font-bold text-xs text-primary animate-bounce">
                  ▼
                </span>
              </div>
            </button>

            {/* Quick Location List */}
            <section className="bg-surface-container-lowest border border-outline-variant/60 p-4 flex flex-col gap-2.5">
              <div className="flex items-center justify-between gap-2 pb-2 border-b border-outline-variant/40">
                <h4 className="font-space font-bold text-xs tracking-wider text-on-surface">
                  LOCALIDADES DESCUBIERTAS
                </h4>
                <span className="font-space text-[10px] text-secondary tabular-nums">
                  {locations.length}
                </span>
              </div>
              <ul className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                {locations.map((loc) => {
                  const isCurrent = loc.id === activeLocation?.id;
                  const isSelected = loc.id === effectiveSelectedLocation?.id;
                  return (
                    <li key={loc.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedLocationId(loc.id);
                          setConfirmDeleteId(null);
                          setInlineVoiceIndex(0);
                        }}
                        className={`w-full min-h-[44px] px-2.5 py-2 border text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                          isSelected
                            ? "bg-surface-container-high border-secondary text-on-surface"
                            : "bg-surface-container border-outline-variant/40 text-on-surface-variant hover:text-on-surface"
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <img
                            src={getLocationSpritePath(
                              loc.sprite_key,
                              loc.location_type
                            )}
                            alt=""
                            className="w-6 h-6 shrink-0"
                            style={{ imageRendering: "pixelated" }}
                          />
                          <span className="font-space font-bold text-xs truncate">
                            {loc.name}
                          </span>
                        </div>
                        <span className="font-space text-[10px] shrink-0 text-primary">
                          {isCurrent ? "AQUÍ" : `(${loc.grid_x},${loc.grid_y})`}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          </aside>
        </div>
      )}

      {/* Create / Edit Location Modal */}
      {formState && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={
            formState.mode === "create"
              ? "Crear localidad"
              : "Editar localidad"
          }
          onClick={() => setFormState(null)}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto"
        >
          <form
            onClick={(e) => e.stopPropagation()}
            onSubmit={(e) => {
              void handleSaveForm(e);
            }}
            className="w-full max-w-lg bg-surface-container-low border-2 border-primary p-5 shadow-[0_0_32px_rgba(255,226,133,0.25)] flex flex-col gap-4 max-h-[90vh] overflow-y-auto"
          >
            <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-outline-variant/40">
              <h3 className="font-space font-bold text-sm sm:text-base text-primary tracking-wider">
                {formState.mode === "create"
                  ? "CREAR LOCALIDAD EN EL MAPA"
                  : "EDITAR LOCALIDAD"}
              </h3>
              <button
                type="button"
                onClick={() => setFormState(null)}
                className="min-h-[40px] min-w-[40px] text-outline hover:text-error font-space text-sm cursor-pointer"
                aria-label="Cerrar"
              >
                ✕
              </button>
            </div>

            <div>
              <label
                htmlFor="loc-name"
                className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1"
              >
                NOMBRE DEL LUGAR REAL
              </label>
              <input
                id="loc-name"
                type="text"
                required
                autoFocus
                maxLength={40}
                value={formState.name}
                onChange={(e) =>
                  setFormState((prev) =>
                    prev ? { ...prev, name: e.target.value } : prev
                  )
                }
                placeholder="Ej. Mi Casa, Gym Barrio, Parque Centenario..."
                className="w-full bg-surface-container-lowest border border-outline-variant/60 px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-primary"
              />
            </div>

            <div>
              <span className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1.5">
                TIPO DE LOCALIDAD
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {LOCATION_TYPES_ORDER.map((typeId) => {
                  const spec = LOCATION_TYPE_SPECS[typeId];
                  const selected = formState.location_type === typeId;
                  return (
                    <button
                      key={typeId}
                      type="button"
                      onClick={() =>
                        setFormState((prev) =>
                          prev
                            ? {
                                ...prev,
                                location_type: typeId,
                                sprite_key: spec.defaultSpriteKey,
                              }
                            : prev
                        )
                      }
                      className={`min-h-[40px] px-2.5 py-1.5 border text-left font-space font-bold text-[11px] flex items-center gap-1.5 cursor-pointer ${
                        selected
                          ? "bg-surface-container-high border-primary text-primary"
                          : "bg-surface-container-lowest border-outline-variant/50 text-on-surface-variant hover:text-on-surface"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[16px]">
                        {spec.icon}
                      </span>
                      <span className="truncate">{spec.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1.5">
                SPRITE EN EL MAPA
              </span>
              <div className="grid grid-cols-5 gap-2">
                {LOCATION_SPRITE_OPTIONS.map((opt) => {
                  const selected = formState.sprite_key === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      title={opt.label}
                      onClick={() =>
                        setFormState((prev) =>
                          prev ? { ...prev, sprite_key: opt.key } : prev
                        )
                      }
                      className={`p-2 border flex flex-col items-center gap-1 cursor-pointer ${
                        selected
                          ? "bg-surface-container-high border-primary"
                          : "bg-surface-container-lowest border-outline-variant/50 opacity-75 hover:opacity-100"
                      }`}
                    >
                      <img
                        src={opt.path}
                        alt={opt.label}
                        className="w-10 h-10"
                        style={{ imageRendering: "pixelated" }}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <span className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1.5">
                LOSETA EN LA GRILLA ({formState.grid_x}, {formState.grid_y})
              </span>
              <div className="grid grid-cols-8 gap-1 bg-surface-container-lowest p-2 border border-outline-variant/50">
                {Array.from({ length: MAP_GRID_SIZE }).map((_, gy) =>
                  Array.from({ length: MAP_GRID_SIZE }).map((__, gx) => {
                    const occupied = isTileOccupied(
                      locations,
                      gx,
                      gy,
                      formState.editId
                    );
                    const selected =
                      formState.grid_x === gx && formState.grid_y === gy;
                    return (
                      <button
                        key={`${gx}-${gy}`}
                        type="button"
                        disabled={occupied}
                        onClick={() =>
                          setFormState((prev) =>
                            prev ? { ...prev, grid_x: gx, grid_y: gy } : prev
                          )
                        }
                        title={
                          occupied
                            ? `(${gx},${gy}) ocupada`
                            : `Seleccionar (${gx},${gy})`
                        }
                        className={`h-7 text-[10px] font-space border transition-colors ${
                          occupied
                            ? "bg-error-container/40 border-error/40 text-error cursor-not-allowed"
                            : selected
                            ? "bg-primary border-primary text-on-primary font-bold cursor-pointer"
                            : "bg-surface-container border-outline-variant/40 text-on-surface-variant hover:border-secondary cursor-pointer"
                        }`}
                      >
                        {occupied ? "×" : selected ? "★" : ""}
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="loc-desc"
                className="block font-space font-bold text-[10px] tracking-widest text-on-surface-variant mb-1"
              >
                NOTA O DESCRIPCIÓN (OPCIONAL)
              </label>
              <input
                id="loc-desc"
                type="text"
                maxLength={120}
                value={formState.description}
                onChange={(e) =>
                  setFormState((prev) =>
                    prev ? { ...prev, description: e.target.value } : prev
                  )
                }
                placeholder="Ej. Donde entreno pesas o resuelvo pendientes..."
                className="w-full bg-surface-container-lowest border border-outline-variant/60 px-3 py-2 text-sm text-on-surface focus:outline-none focus:border-secondary"
              />
            </div>

            {formError && (
              <div className="bg-error-container/70 border border-error px-3 py-2 text-on-error-container text-xs font-space">
                ⚠ {formError}
              </div>
            )}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setFormState(null)}
                className="min-h-[44px] px-4 py-2 bg-surface-container border border-outline-variant text-on-surface-variant font-space font-bold text-xs cursor-pointer"
              >
                CANCELAR
              </button>
              <button
                type="submit"
                disabled={savingForm}
                className="min-h-[44px] px-5 py-2 bg-primary text-on-primary font-space font-bold text-xs tracking-wider hover:brightness-110 disabled:opacity-60 cursor-pointer"
              >
                {savingForm
                  ? "GUARDANDO..."
                  : formState.mode === "create"
                  ? "ANCLAR EN MAPA"
                  : "GUARDAR CAMBIOS"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* World Log Modal */}
      <WorldLogModal
        userId={userId}
        isOpen={worldLogOpen}
        entries={logEntries}
        loading={logLoading}
        onClose={() => setWorldLogOpen(false)}
      />

      {/* Guild Board Modal (Fase 2A) */}
      <GuildBoardModal
        isOpen={guildBoardOpen}
        onClose={() => setGuildBoardOpen(false)}
        availableMissions={availableGuildMissions}
        acceptedMissions={acceptedGuildMissions}
        loading={guildMissionsLoading}
        vitalitySummary={vitalitySummary}
        preparedSummary={preparedCombatSummary}
        actionError={combatActionError}
        onAcceptMission={onAcceptGuildMission}
        onAbandonStaged={onAbandonStagedEncounter}
      />

      {/* Undertale Dialogue Box */}
      {dialogueState && (
        <WorldDialogueBox
          speaker={dialogueState.speaker}
          lines={dialogueState.lines}
          onClose={() => setDialogueState(null)}
        />
      )}

      {/* DEV-only TODO: Topología del mundo reservada para Nivel 2 */}
      {import.meta.env.DEV && (
        <section className="bg-surface-container border border-outline-variant/50 p-4 flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-space font-bold text-xs tracking-wider text-tertiary">
              TODO (SOLO DEV) · SITIOS RESERVADOS PARA NIVEL 2
            </h3>
            <span className="font-space text-[10px] text-on-surface-variant">
              No visible en producción
            </span>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {WORLD_SITES_CATALOG.map((site) => (
              <li
                key={site.id}
                className="bg-surface-container-lowest border border-outline-variant/40 p-2.5 flex flex-col gap-1"
              >
                <div className="flex items-center justify-between gap-2 font-space text-[11px]">
                  <span className="font-bold text-primary">{site.name}</span>
                  <span className="text-secondary text-[10px]">
                    {site.status}
                  </span>
                </div>
                <p className="font-geist text-[11px] text-on-surface-variant">
                  Ruta /{site.id} ·{" "}
                  {site.groupedTabs.length > 0
                    ? `Agrupa: ${site.groupedTabs.join(", ")}`
                    : site.nivel2Summary}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default MapaView;

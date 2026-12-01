import { useCallback, useEffect, useRef, useState } from "react";
import { useOptionalWorldLog } from "../context/worldLogStore";
import { supabase } from "../supabaseClient";
import {
  acceptMission as applyAcceptMission,
  abandonMission as applyAbandonMission,
  completeMission as applyCompleteMission,
  extractBoardDate,
  failMission as applyFailMission,
  filterActiveBoardMissions,
  findExpiredUnacceptedMissions,
  generateDailyMissions,
  shouldRegenerateBoard,
} from "../utils/combat/guildBoard";
import { getMonsterByKey } from "../utils/combat/monstersCatalog";
import type { GuildMissionRecord } from "../utils/combat/types";
import { buildGuildMissionAcceptedLogInput } from "../utils/worldLog";

const LOCAL_GUILD_MISSIONS_KEY = "liferpg_guild_missions_fallback_v1";
const LOCAL_GUILD_BOARD_META_KEY = "liferpg_guild_board_meta_v1";

interface GuildBoardLocalStore {
  lastGeneratedDate: string | null;
  expiredLoggedIds: string[];
}

function readBoardMeta(userId: string): GuildBoardLocalStore {
  try {
    const raw = localStorage.getItem(`${LOCAL_GUILD_BOARD_META_KEY}_${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GuildBoardLocalStore>;
      return {
        lastGeneratedDate:
          typeof parsed.lastGeneratedDate === "string"
            ? parsed.lastGeneratedDate
            : null,
        expiredLoggedIds: Array.isArray(parsed.expiredLoggedIds)
          ? parsed.expiredLoggedIds
          : [],
      };
    }
  } catch {
    // ignore read error
  }
  return { lastGeneratedDate: null, expiredLoggedIds: [] };
}

function writeBoardMeta(userId: string, meta: GuildBoardLocalStore) {
  try {
    localStorage.setItem(
      `${LOCAL_GUILD_BOARD_META_KEY}_${userId}`,
      JSON.stringify({
        lastGeneratedDate: meta.lastGeneratedDate,
        expiredLoggedIds: meta.expiredLoggedIds.slice(-100),
      })
    );
  } catch {
    // ignore write error
  }
}

function readLocalGuildMissions(userId: string): GuildMissionRecord[] {
  try {
    const raw = localStorage.getItem(`${LOCAL_GUILD_MISSIONS_KEY}_${userId}`);
    if (raw) {
      return JSON.parse(raw) as GuildMissionRecord[];
    }
  } catch {
    // ignore read error
  }
  return [];
}

function writeLocalGuildMissions(userId: string, missions: GuildMissionRecord[]) {
  try {
    localStorage.setItem(
      `${LOCAL_GUILD_MISSIONS_KEY}_${userId}`,
      JSON.stringify(missions)
    );
  } catch {
    // ignore write error
  }
}

export function useGuildMissions(userId: string) {
  const { logWorldEvent } = useOptionalWorldLog();
  const [missions, setMissions] = useState<GuildMissionRecord[]>(() =>
    readLocalGuildMissions(userId)
  );
  const [lastGeneratedDate, setLastGeneratedDate] = useState<string | null>(
    () => readBoardMeta(userId).lastGeneratedDate
  );
  const [boardCutoffIso, setBoardCutoffIso] = useState<string>(() =>
    new Date().toISOString()
  );
  const [loading, setLoading] = useState(true);
  const useFallbackStorage = useRef(false);
  const missionsRef = useRef<GuildMissionRecord[]>(missions);
  const metaRef = useRef<GuildBoardLocalStore>(readBoardMeta(userId));

  const saveLocalSnapshot = useCallback(
    (nextMissions: GuildMissionRecord[], nextDate?: string | null) => {
      missionsRef.current = nextMissions;
      setMissions(nextMissions);
      setBoardCutoffIso(new Date().toISOString());
      writeLocalGuildMissions(userId, nextMissions);
      if (nextDate !== undefined) {
        const nextMeta: GuildBoardLocalStore = {
          ...metaRef.current,
          lastGeneratedDate: nextDate,
        };
        metaRef.current = nextMeta;
        setLastGeneratedDate(nextDate);
        writeBoardMeta(userId, nextMeta);
      }
    },
    [userId]
  );

  useEffect(() => {
    let active = true;

    async function loadAndGenerateBoard() {
      const nowIso = new Date().toISOString();
      const todayDate = extractBoardDate(nowIso);

      const { data, error } = await supabase
        .from("guild_missions")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false });

      if (!active) return;

      let currentMissions: GuildMissionRecord[];
      if (error) {
        useFallbackStorage.current = true;
        currentMissions = readLocalGuildMissions(userId);
      } else {
        useFallbackStorage.current = false;
        currentMissions = (data ?? []) as GuildMissionRecord[];
      }

      // Detectar expiradas sin duplicar logs
      const newlyExpired = findExpiredUnacceptedMissions(currentMissions, nowIso).filter(
        (m) => !metaRef.current.expiredLoggedIds.includes(m.id)
      );
      if (newlyExpired.length > 0) {
        const nextLogged = [
          ...metaRef.current.expiredLoggedIds,
          ...newlyExpired.map((m) => m.id),
        ];
        metaRef.current = { ...metaRef.current, expiredLoggedIds: nextLogged };
        writeBoardMeta(userId, metaRef.current);

        for (const exp of newlyExpired) {
          const monster = getMonsterByKey(exp.monster_key);
          void logWorldEvent({
            event_type: "guild_mission_expired",
            title: `Contrato expirado: ${monster?.name ?? exp.monster_key}`,
            narrative: `El encargo de rango ${exp.rank} en ${exp.location_type} expiró sin consecuencias.`,
            metadata: { missionId: exp.id, rank: exp.rank },
          });
        }
      }

      // Verificar si toca generar el tablón diario (comparando fecha del servidor o meta local)
      const latestGeneratedDate = currentMissions.reduce<string | null>(
        (latest, m) => {
          const d = m.encounter_config?.generatedDate ?? extractBoardDate(m.created_at);
          return !latest || d > latest ? d : latest;
        },
        metaRef.current.lastGeneratedDate
      );

      if (shouldRegenerateBoard(latestGeneratedDate, todayDate)) {
        const freshMissions = generateDailyMissions(
          userId,
          nowIso,
          currentMissions
        );

        if (freshMissions.length > 0 && !useFallbackStorage.current) {
          const { error: insertError } = await supabase
            .from("guild_missions")
            .insert(
              freshMissions.map((m) => ({
                id: m.id,
                user_id: m.user_id,
                rank: m.rank,
                location_type: m.location_type,
                monster_key: m.monster_key,
                encounter_config: m.encounter_config,
                expires_at: m.expires_at,
                accepted_at: m.accepted_at,
                completed_at: m.completed_at,
                failed_at: m.failed_at,
                created_at: m.created_at,
              }))
            );
          if (insertError) {
            useFallbackStorage.current = true;
          }
        }

        const merged = [...freshMissions, ...currentMissions];
        if (!active) return;
        saveLocalSnapshot(merged, todayDate);
      } else {
        saveLocalSnapshot(currentMissions, latestGeneratedDate ?? todayDate);
      }

      if (active) setLoading(false);
    }

    void loadAndGenerateBoard();
    return () => {
      active = false;
    };
  }, [logWorldEvent, saveLocalSnapshot, userId]);

  const updateMissionRow = useCallback(
    async (
      missionId: string,
      transform: (m: GuildMissionRecord, nowIso: string) => GuildMissionRecord
    ): Promise<GuildMissionRecord | null> => {
      const nowIso = new Date().toISOString();
      const target = missionsRef.current.find((m) => m.id === missionId);
      if (!target) return null;

      const updated = transform(target, nowIso);
      const nextList = missionsRef.current.map((m) =>
        m.id === missionId ? updated : m
      );
      saveLocalSnapshot(nextList);

      if (!useFallbackStorage.current) {
        const { error } = await supabase
          .from("guild_missions")
          .update({
            accepted_at: updated.accepted_at,
            completed_at: updated.completed_at,
            failed_at: updated.failed_at,
          })
          .eq("id", missionId)
          .eq("user_id", userId);
        if (error) {
          useFallbackStorage.current = true;
        }
      }

      return updated;
    },
    [saveLocalSnapshot, userId]
  );

  const acceptMission = useCallback(
    async (missionId: string): Promise<GuildMissionRecord | null> => {
      const updated = await updateMissionRow(missionId, applyAcceptMission);
      if (updated) {
        const monster = getMonsterByKey(updated.monster_key);
        void logWorldEvent(
          buildGuildMissionAcceptedLogInput({
            monsterName: monster?.name ?? updated.monster_key,
            rank: updated.rank,
            locationType: updated.location_type,
            missionId: updated.id,
          })
        );
      }
      return updated;
    },
    [logWorldEvent, updateMissionRow]
  );

  const completeMission = useCallback(
    async (missionId: string): Promise<GuildMissionRecord | null> => {
      const updated = await updateMissionRow(missionId, applyCompleteMission);
      if (updated) {
        const monster = getMonsterByKey(updated.monster_key);
        void logWorldEvent({
          event_type: "guild_mission_completed",
          title: `Contrato completado: ${monster?.name ?? updated.monster_key}`,
          narrative: `Sellaste con victoria el encargo rango ${updated.rank} del Gremio.`,
          metadata: { missionId: updated.id, rank: updated.rank },
        });
      }
      return updated;
    },
    [logWorldEvent, updateMissionRow]
  );

  const failMission = useCallback(
    async (missionId: string): Promise<GuildMissionRecord | null> => {
      const updated = await updateMissionRow(missionId, applyFailMission);
      if (updated) {
        const monster = getMonsterByKey(updated.monster_key);
        void logWorldEvent({
          event_type: "guild_mission_failed",
          title: `Contrato fallido: ${monster?.name ?? updated.monster_key}`,
          narrative: `El contrato de rango ${updated.rank} quedó anulado tras la derrota y desaparece del tablón.`,
          metadata: { missionId: updated.id, rank: updated.rank },
        });
      }
      return updated;
    },
    [logWorldEvent, updateMissionRow]
  );

  const abandonMission = useCallback(
    async (missionId: string): Promise<GuildMissionRecord | null> => {
      return updateMissionRow(missionId, (m) => applyAbandonMission(m));
    },
    [updateMissionRow]
  );

  const activeBoardMissions = filterActiveBoardMissions(missions, boardCutoffIso);
  const availableMissions = activeBoardMissions.filter((m) => !m.accepted_at);
  const acceptedMissions = activeBoardMissions.filter((m) => Boolean(m.accepted_at));

  return {
    missions,
    activeBoardMissions,
    availableMissions,
    acceptedMissions,
    lastGeneratedDate,
    loading,
    acceptMission,
    completeMission,
    failMission,
    abandonMission,
  };
}

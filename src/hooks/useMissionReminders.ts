import { useCallback, useEffect, useRef, useState } from "react";
import { getLocalDateStr } from "../utils/questBalance";
import type { Mission } from "./useMissions";

export type NotificationPermissionState =
  | "default"
  | "granted"
  | "denied"
  | "unsupported";

const REMINDERS_ENABLED_KEY = "liferpg_mission_reminders_enabled_v1";
const REMINDERS_SENT_KEY = "liferpg_mission_reminders_sent_v1";
const CHECK_INTERVAL_MS = 60_000;

function isNotificationSupported(): boolean {
  return typeof window !== "undefined" && "Notification" in window;
}

function getCurrentPermission(): NotificationPermissionState {
  if (!isNotificationSupported()) return "unsupported";
  return Notification.permission;
}

function readRemindersEnabled(userId: string): boolean {
  try {
    const raw = localStorage.getItem(`${REMINDERS_ENABLED_KEY}_${userId}`);
    if (raw === "true") return true;
    if (raw === "false") return false;
  } catch {
    // ignore storage read error
  }
  return getCurrentPermission() === "granted";
}

function writeRemindersEnabled(userId: string, enabled: boolean) {
  try {
    localStorage.setItem(
      `${REMINDERS_ENABLED_KEY}_${userId}`,
      enabled ? "true" : "false"
    );
  } catch {
    // ignore storage write error
  }
}

function readSentMap(userId: string): Record<string, string> {
  try {
    const raw = localStorage.getItem(`${REMINDERS_SENT_KEY}_${userId}`);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
        return parsed as Record<string, string>;
      }
    }
  } catch {
    // ignore storage read error
  }
  return {};
}

function writeSentMap(userId: string, sentMap: Record<string, string>) {
  try {
    localStorage.setItem(
      `${REMINDERS_SENT_KEY}_${userId}`,
      JSON.stringify(sentMap)
    );
  } catch {
    // ignore storage write error
  }
}

function parseTimeToMinutes(hhmm: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(hhmm.trim());
  if (!match) return null;
  const hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (
    !Number.isInteger(hours) ||
    !Number.isInteger(minutes) ||
    hours < 0 ||
    hours > 23 ||
    minutes < 0 ||
    minutes > 59
  ) {
    return null;
  }
  return hours * 60 + minutes;
}

function dispatchMissionNotification(mission: Mission, todayStr: string): boolean {
  if (!isNotificationSupported() || Notification.permission !== "granted") {
    return false;
  }

  try {
    const reminderLabel = mission.reminder_time ?? "hoy";
    const notif = new Notification(`⏰ LifeRPG · ${mission.title}`, {
      body: `Misión Rango ${mission.rank} programada para las ${reminderLabel}. ¡Completala para sumar XP y Oro!`,
      tag: `liferpg-mission-${mission.id}-${todayStr}`,
      icon: "/favicon.svg",
    });
    notif.onclick = () => {
      if (typeof window !== "undefined") {
        window.focus();
      }
      notif.close();
    };
    return true;
  } catch {
    return false;
  }
}

export function useMissionReminders(userId: string, dueTodayMissions: Mission[]) {
  const supported = isNotificationSupported();
  const [permission, setPermission] = useState<NotificationPermissionState>(() =>
    getCurrentPermission()
  );
  const [enabled, setEnabled] = useState<boolean>(() =>
    readRemindersEnabled(userId)
  );
  const [lastNotifiedInfo, setLastNotifiedInfo] = useState<string | null>(null);

  const dueMissionsRef = useRef<Mission[]>(dueTodayMissions);
  useEffect(() => {
    dueMissionsRef.current = dueTodayMissions;
  }, [dueTodayMissions]);

  const checkAndNotifyDueMissions = useCallback(() => {
    if (!isNotificationSupported()) return;
    const currentPerm = Notification.permission;
    setPermission(currentPerm);

    if (currentPerm !== "granted" || !enabled) {
      return;
    }

    const now = new Date();
    const todayStr = getLocalDateStr(now);
    const nowMinutes = now.getHours() * 60 + now.getMinutes();

    const prevSent = readSentMap(userId);
    const cleanedSent: Record<string, string> = {};
    for (const [missionId, stamp] of Object.entries(prevSent)) {
      if (typeof stamp === "string" && stamp.startsWith(`${todayStr}|`)) {
        cleanedSent[missionId] = stamp;
      }
    }

    let changed = Object.keys(cleanedSent).length !== Object.keys(prevSent).length;
    let latestTitle: string | null = null;

    for (const mission of dueMissionsRef.current) {
      if (!mission.reminder_time || mission.is_paused) continue;
      const targetMinutes = parseTimeToMinutes(mission.reminder_time);
      if (targetMinutes === null || nowMinutes < targetMinutes) continue;

      const dedupeKey = `${todayStr}|${mission.reminder_time}`;
      if (cleanedSent[mission.id] === dedupeKey) continue;

      const fired = dispatchMissionNotification(mission, todayStr);
      if (fired) {
        cleanedSent[mission.id] = dedupeKey;
        changed = true;
        latestTitle = `${mission.title} (${mission.reminder_time})`;
      }
    }

    if (changed) {
      writeSentMap(userId, cleanedSent);
    }
    if (latestTitle) {
      setLastNotifiedInfo(latestTitle);
    }
  }, [enabled, userId]);

  useEffect(() => {
    if (!supported || permission !== "granted" || !enabled) {
      return;
    }

    const initialTimer = window.setTimeout(() => {
      checkAndNotifyDueMissions();
    }, 1200);

    const intervalId = window.setInterval(() => {
      checkAndNotifyDueMissions();
    }, CHECK_INTERVAL_MS);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(intervalId);
    };
  }, [checkAndNotifyDueMissions, enabled, permission, supported]);

  const toggleReminders = useCallback(async (): Promise<{
    permission: NotificationPermissionState;
    enabled: boolean;
  }> => {
    if (!isNotificationSupported()) {
      setPermission("unsupported");
      return { permission: "unsupported", enabled: false };
    }

    let currentPerm: NotificationPermissionState = Notification.permission;
    if (currentPerm === "default") {
      try {
        currentPerm = await Notification.requestPermission();
      } catch {
        currentPerm = Notification.permission;
      }
    }
    setPermission(currentPerm);

    if (currentPerm !== "granted") {
      setEnabled(false);
      writeRemindersEnabled(userId, false);
      return { permission: currentPerm, enabled: false };
    }

    const nextEnabled = !enabled;
    setEnabled(nextEnabled);
    writeRemindersEnabled(userId, nextEnabled);

    if (nextEnabled) {
      window.setTimeout(() => {
        checkAndNotifyDueMissions();
      }, 150);
    }

    return { permission: currentPerm, enabled: nextEnabled };
  }, [checkAndNotifyDueMissions, enabled, userId]);

  const sendTestReminder = useCallback(() => {
    if (!isNotificationSupported() || Notification.permission !== "granted") {
      return false;
    }
    try {
      const notif = new Notification("⚔️ LifeRPG · Alarma del Gremio activa", {
        body: "Las alertas locales de misiones están funcionando correctamente en este dispositivo.",
        tag: "liferpg-mission-test",
        icon: "/favicon.svg",
      });
      notif.onclick = () => {
        if (typeof window !== "undefined") window.focus();
        notif.close();
      };
      setLastNotifiedInfo("Prueba de alarma enviada");
      return true;
    } catch {
      return false;
    }
  }, []);

  const scheduledTodayCount = dueTodayMissions.filter(
    (m) => Boolean(m.reminder_time) && !m.is_paused
  ).length;

  return {
    supported,
    permission,
    enabled: supported && permission === "granted" && enabled,
    scheduledTodayCount,
    lastNotifiedInfo,
    toggleReminders,
    sendTestReminder,
  };
}

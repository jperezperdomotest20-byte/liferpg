export interface StreakMilestone {
  days: number;
  title: string;
  rewardHint: string;
}

export interface StreakMilestoneInfo {
  currentStreak: number;
  nextMilestone: number;
  daysRemaining: number;
  progressPct: number;
  milestoneTitle: string;
  rewardHint: string;
}

export const STREAK_MILESTONES: readonly StreakMilestone[] = [
  { days: 3, title: "Chispa Constante", rewardHint: "Sello de constancia inicial" },
  { days: 7, title: "Semana de Hierro", rewardHint: "Emblema semanal (Fase 2)" },
  { days: 14, title: "Pulso del Gremio", rewardHint: "Suministro de exploración (Fase 2)" },
  { days: 30, title: "Determinación Lunar", rewardHint: "Reliquia de racha (Fase 2)" },
  { days: 60, title: "Guardia Veterana", rewardHint: "Aura veterana (Fase 2)" },
  { days: 100, title: "Centurión Dark World", rewardHint: "Título Centurión (Fase 2)" },
  { days: 180, title: "Pilar Inquebrantable", rewardHint: "Insignia de bastión (Fase 2)" },
  { days: 365, title: "Leyenda Anual", rewardHint: "Corona del Dark World (Fase 2)" },
] as const;

export function getStreakMilestoneInfo(streakDays: number): StreakMilestoneInfo {
  const safeStreak = Math.max(0, streakDays);
  const foundIndex = STREAK_MILESTONES.findIndex((m) => safeStreak < m.days);

  let nextMilestone: number;
  let milestoneTitle: string;
  let rewardHint: string;
  let prevAnchor = 0;

  if (foundIndex >= 0) {
    const found = STREAK_MILESTONES[foundIndex];
    prevAnchor = foundIndex > 0 ? STREAK_MILESTONES[foundIndex - 1].days : 0;
    nextMilestone = found.days;
    milestoneTitle = found.title;
    rewardHint = found.rewardHint;
  } else {
    const step = 100;
    const base = Math.floor(safeStreak / step) * step;
    prevAnchor = base;
    nextMilestone = base + step;
    milestoneTitle = `Hito ${nextMilestone} Días`;
    rewardHint = "Cofre de constancia legendaria (Fase 2)";
  }

  const span = Math.max(1, nextMilestone - prevAnchor);
  const progressPct = Math.min(
    100,
    Math.max(0, Math.round(((safeStreak - prevAnchor) / span) * 100))
  );

  return {
    currentStreak: safeStreak,
    nextMilestone,
    daysRemaining: Math.max(0, nextMilestone - safeStreak),
    progressPct,
    milestoneTitle,
    rewardHint,
  };
}

export function getUnlockedStreakMilestones(streakDays: number): StreakMilestone[] {
  const safeStreak = Math.max(0, streakDays);
  return STREAK_MILESTONES.filter((m) => safeStreak >= m.days);
}

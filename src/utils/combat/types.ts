import type { QuestRank } from "../questBalance";

export type CombatLocationType =
  | "hogar"
  | "gimnasio"
  | "parque"
  | "trabajo"
  | "cafeteria";

export type CombatTacticId =
  | "brute"
  | "speed"
  | "endurance"
  | "tactical"
  | "defensive";

export type PhysicalProfile = "explosive" | "endurance" | "mixed";

export type MaterialKey =
  | "fibra"
  | "acero"
  | "madera"
  | "papel"
  | "esencia"
  | "fibra_fina"
  | "acero_templado"
  | "madera_ancestral"
  | "pergamino_antiguo"
  | "esencia_pura";

export type MaterialRarity = "primary" | "secondary" | "rare";

export interface MonsterDefinition {
  id: string;
  key: string;
  name: string;
  title: string;
  location_type: CombatLocationType;
  sprite_key: string;
  base_hp: number;
  base_strength: number;
  base_speed: number;
  base_defense: number;
  physical_profile: PhysicalProfile;
  weakness_tactic: CombatTacticId;
  is_boss: boolean;
  variant_of: string | null;
  phase_count: number;
  exercise_theme: string;
  dialogue_entry: string[];
  dialogue_attack: string[];
  dialogue_defeat: string[];
}

export type MonsterTier = "low" | "medium" | "high";

export interface ScaledMonsterInstance {
  instanceId: string;
  monsterKey: string;
  name: string;
  tier: MonsterTier;
  maxHp: number;
  currentHp: number;
  strength: number;
  speed: number;
  defense: number;
  physicalProfile: PhysicalProfile;
  weaknessTactic: CombatTacticId;
  isBoss: boolean;
}

export interface EncounterComposition {
  rank: QuestRank;
  locationType: CombatLocationType;
  primaryMonsterKey: string;
  units: ScaledMonsterInstance[];
  totalHp: number;
  unitCount: number;
  hasBoss: boolean;
  recommendedTactic: CombatTacticId;
  vitalityCost: number;
}

export interface TacticSpec {
  id: CombatTacticId;
  name: string;
  shortTag: string;
  description: string;
  repsMultiplier: number;
  restMultiplier: number;
  damageMultiplier: number;
  fatigueCostMultiplier: number;
  incomingDamageMultiplier: number;
  interruptsCounter: boolean;
  sessionVitalityRestore: number;
}

export interface EffectiveTacticModifiers {
  tacticId: CombatTacticId;
  isCounter: boolean;
  difficultyFactor: number;
  repsMultiplier: number;
  restMultiplier: number;
  damageMultiplier: number;
  fatigueCostMultiplier: number;
  incomingDamageMultiplier: number;
  interruptsCounter: boolean;
  sessionVitalityRestore: number;
}

export interface PlayerVitalityRecord {
  user_id: string;
  current_vitality: number;
  max_vitality: number;
  daily_recovery: number;
  min_vitality_to_fight: number;
  last_vitality_update: string;
  total_combats: number;
  total_victories: number;
  total_defeats: number;
  updated_at?: string;
}

export interface VitalityPenaltySummary {
  currentVitality: number;
  maxVitality: number;
  deficit: number;
  deficitRatio: number;
  canFight: boolean;
  blockReason: string | null;
  initialSessionFatigue: number;
  startingSessionVitality: number;
  damageMultiplier: number;
}

export interface SessionFatigueState {
  sessionVitality: number;
  maxSessionVitality: number;
  fatigue: number;
  peakFatigue: number;
  isDefeated: boolean;
}

export interface BossSequencePuzzle {
  id: string;
  instruction: string;
  interruptRounds: number[];
  forbiddenInterruptRounds: number[];
  finalRoundNumber: number;
}

export interface BossPuzzleEvaluation {
  resolved: boolean;
  succeeded: boolean;
  finalRoundDifficultyFactor: number;
  statusNote: string;
}

export interface CombatRoundPlan {
  roundNumber: number;
  blockIndex: number;
  blockRoundIndex: number;
  blockSize: number;
  targetUnitIndex: number;
  exerciseLabel: string;
  baseTargetReps: number;
  baseRestSeconds: number;
  baseWorkSeconds: number;
  suggestedTactic: CombatTacticId;
  isBlockEnd: boolean;
  pauseNarrativeAfter: string | null;
}

export interface RoundPrescription {
  roundNumber: number;
  tacticId: CombatTacticId;
  isCounter: boolean;
  exerciseLabel: string;
  targetReps: number;
  targetRestSeconds: number;
  estimatedWorkSeconds: number;
  interruptsCounter: boolean;
  restoresSessionVitality: number;
}

export interface RoundPerformanceInput {
  repsCompleted: number;
  durationSeconds: number;
  restSecondsTaken: number;
  tacticId?: CombatTacticId;
}

export interface RoundResolution {
  roundNumber: number;
  tacticUsed: CombatTacticId;
  isCounter: boolean;
  targetReps: number;
  repsCompleted: number;
  completionRatio: number;
  damageDealt: number;
  counterDamageTaken: number;
  interruptedMonster: boolean;
  sessionVitalityRestored: number;
  fatigueDelta: number;
  nextFatigueState: SessionFatigueState;
  events: string[];
}

export interface MaterialSpec {
  key: MaterialKey;
  name: string;
  rarity: MaterialRarity;
  locationType: CombatLocationType;
  description: string;
}

export interface MaterialDrop {
  materialKey: MaterialKey;
  materialName: string;
  rarity: MaterialRarity;
  quantity: number;
  fromPity: boolean;
}

export interface LootResolutionResult {
  drops: MaterialDrop[];
  nextMissesSinceRare: number;
  rareDropped: boolean;
  pityTriggered: boolean;
  primaryMaterialKey: MaterialKey;
}

export interface InventoryMaterialRecord {
  user_id: string;
  material_key: MaterialKey;
  quantity: number;
  last_drop_at: string | null;
}

export interface MaterialPityRecord {
  user_id: string;
  material_key: MaterialKey;
  misses_since_rare: number;
}

export interface GuildEncounterConfig {
  composition: EncounterComposition;
  recommendedTactic: CombatTacticId;
  generatedDate: string;
  primaryMaterialKey: MaterialKey;
}

export interface GuildMissionRecord {
  id: string;
  user_id: string;
  rank: QuestRank;
  location_type: CombatLocationType;
  monster_key: string;
  encounter_config: GuildEncounterConfig;
  expires_at: string;
  accepted_at: string | null;
  completed_at: string | null;
  failed_at: string | null;
  created_at: string;
}

export type CombatSessionStatus =
  | "idle"
  | "staging"
  | "active"
  | "paused"
  | "resolved";

export type CombatResultType = "victory" | "defeat" | "abandon";

export interface CombatLogRecord {
  id: string;
  user_id: string;
  mission_id: string | null;
  monster_key: string;
  location_type: CombatLocationType;
  result: CombatResultType;
  rounds_completed: number;
  reps_total: number;
  fatigue_peak: number;
  vitality_spent: number;
  drops: MaterialDrop[];
  tactics_used: CombatTacticId[];
  duration_seconds: number;
  started_at: string;
  ended_at: string;
  created_at: string;
}

export interface CombatOutcomeSummary {
  result: CombatResultType;
  missionId: string;
  monsterKey: string;
  monsterName: string;
  locationType: CombatLocationType;
  roundsCompleted: number;
  repsTotal: number;
  fatiguePeak: number;
  vitalitySpent: number;
  drops: MaterialDrop[];
  tacticsUsed: CombatTacticId[];
  durationSeconds: number;
  narrative: string;
}

export interface CombatSessionState {
  status: CombatSessionStatus;
  mission: GuildMissionRecord;
  monster: MonsterDefinition;
  encounter: EncounterComposition;
  units: ScaledMonsterInstance[];
  activeUnitIndex: number;
  rounds: CombatRoundPlan[];
  currentRoundIndex: number;
  awaitingBlockPause: boolean;
  pauseNarrative: string | null;
  puzzle: BossSequencePuzzle | null;
  selectedTactic: CombatTacticId;
  tacticsUsed: CombatTacticId[];
  fatigueState: SessionFatigueState;
  repsTotal: number;
  totalDurationSeconds: number;
  startedAt: string;
  endedAt: string | null;
  lastRoundResolution: RoundResolution | null;
  outcome: CombatOutcomeSummary | null;
}

export interface CombatViewModel {
  status: CombatSessionStatus;
  missionId: string;
  rank: QuestRank;
  locationType: CombatLocationType;
  monsterName: string;
  monsterTitle: string;
  spriteKey: string;
  recommendedTactic: CombatTacticId;
  selectedTactic: CombatTacticId;
  weaknessTactic: CombatTacticId;
  activeUnit: ScaledMonsterInstance | null;
  remainingUnits: number;
  totalUnits: number;
  encounterCurrentHp: number;
  encounterMaxHp: number;
  currentRound: CombatRoundPlan | null;
  currentPrescription: RoundPrescription | null;
  totalRounds: number;
  roundsCompleted: number;
  awaitingBlockPause: boolean;
  pauseNarrative: string | null;
  puzzle: BossSequencePuzzle | null;
  puzzleEvaluation: BossPuzzleEvaluation | null;
  fatigueState: SessionFatigueState;
  vitalitySummary: VitalityPenaltySummary;
  lastRoundResolution: RoundResolution | null;
  outcome: CombatOutcomeSummary | null;
}

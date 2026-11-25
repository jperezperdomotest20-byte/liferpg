import { useState } from "react";
import type { Chest, ChestColor, NewChest } from "../hooks/useChests";
import ChestForm from "./ChestForm";

interface ChestsViewProps {
  chests: Chest[];
  colors: ChestColor[];
  loading: boolean;
  error: string | null;
  availablePercentage: number;
  addChest: (input: NewChest) => Promise<{ error: string | null }>;
  updateChest: (
    id: string,
    input: NewChest
  ) => Promise<{ error: string | null }>;
  deleteChest: (id: string) => Promise<{ error: string | null }>;
}

function ChestsView({
  chests,
  colors,
  loading,
  error,
  availablePercentage,
  addChest,
  updateChest,
  deleteChest,
}: ChestsViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [editingChest, setEditingChest] = useState<Chest | null>(null);

  function openCreate() {
    setEditingChest(null);
    setShowForm(true);
  }

  function openEdit(chest: Chest) {
    setEditingChest(chest);
    setShowForm(true);
  }

  function closeForm() {
    setShowForm(false);
    setEditingChest(null);
  }

  async function handleSubmit(input: NewChest) {
    const { error } = editingChest
      ? await updateChest(editingChest.id, input)
      : await addChest(input);
    if (!error) closeForm();
    return { error };
  }

  async function handleDelete() {
    if (!editingChest) return { error: "No hay cofre seleccionado" };
    const { error } = await deleteChest(editingChest.id);
    if (!error) closeForm();
    return { error };
  }

  const distributionSummary =
    chests.length > 0
      ? chests.map((c) => `${c.percentage}%`).join(" / ")
      : "SIN COFRES";

  if (loading) {
    return (
      <section className="bg-surface-container-lowest border border-outline-variant/50 p-4">
        <div className="flex items-center gap-2 mb-3">
          <span className="material-symbols-outlined text-primary text-[20px]">
            stars
          </span>
          <h2 className="font-space font-bold text-lg text-primary tracking-wide">
            SALA DEL TESORO
          </h2>
        </div>
        <div className="font-space text-xs text-on-surface-variant text-center py-6 animate-pulse">
          INVOCANDO COFRES DEL TESORO...
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="bg-surface-container-lowest border border-outline-variant/50 p-4">
        <div className="flex items-center gap-2 mb-3">
          <span className="material-symbols-outlined text-primary text-[20px]">
            stars
          </span>
          <h2 className="font-space font-bold text-lg text-primary tracking-wide">
            SALA DEL TESORO
          </h2>
        </div>
        <div className="bg-error-container/70 border border-error px-3 py-2 text-on-error-container text-xs font-space">
          ⚠ {error}
        </div>
      </section>
    );
  }

  return (
    <>
      <section className="flex flex-col gap-4">
        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 bg-surface-container-lowest border border-outline-variant/50 p-3 shadow-sm">
          <div className="flex items-center gap-2.5">
            <span className="material-symbols-outlined text-primary text-[20px]">
              stars
            </span>
            <div>
              <h2 className="font-space font-bold text-lg text-primary tracking-wide">
                SALA DEL TESORO
              </h2>
              <p className="font-space font-bold text-[10px] tracking-widest text-on-surface-variant">
                DISTRIBUCIÓN DE BOTÍN [{distributionSummary}] · DISPONIBLE:{" "}
                <span className="text-secondary">{availablePercentage}%</span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="self-start sm:self-auto flex items-center gap-1.5 px-3 py-1.5 bg-surface-container border border-secondary/50 text-secondary hover:bg-surface-container-high hover:border-secondary transition-colors font-space font-bold text-xs tracking-wider cursor-pointer"
          >
            <span className="material-symbols-outlined text-[16px]">add</span>
            NUEVO COFRE
          </button>
        </div>

        {/* Chest Grid */}
        {chests.length === 0 ? (
          <div className="bg-surface-container border border-outline-variant/50 text-on-surface-variant text-sm text-center py-8 font-space">
            📭 No hay cofres todavía. Creá el primero para distribuir tu oro.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {chests.map((chest) => {
              const statusLabel =
                chest.balance > 0
                  ? "ESTADO: SALUDABLE"
                  : chest.balance === 0
                  ? "ESTADO: VACÍO"
                  : "ESTADO: EN DÉFICIT";

              return (
                <button
                  key={chest.id}
                  type="button"
                  onClick={() => openEdit(chest)}
                  className="bg-surface-container border-2 p-4 flex flex-col justify-between gap-4 shadow-md transition-all hover:-translate-y-1 hover:bg-surface-container-high relative group text-left cursor-pointer"
                  style={{
                    borderColor: chest.color,
                    boxShadow: `0 0 18px ${chest.color}22`,
                  }}
                >
                  <div className="flex items-start justify-between w-full">
                    {/* User's custom pixel-art chest sprite */}
                    <div className="w-14 h-14 bg-surface-container-lowest border border-outline-variant/50 flex items-center justify-center shadow-inner p-1.5">
                      <img
                        src={chest.icon}
                        alt={chest.name}
                        className="w-11 h-11 object-contain"
                        style={{ imageRendering: "pixelated" }}
                      />
                    </div>
                    <span
                      className="font-space font-bold text-[10px] tracking-widest px-2 py-0.5 bg-surface-container-highest border"
                      style={{
                        color: chest.color,
                        borderColor: `${chest.color}66`,
                      }}
                    >
                      {chest.percentage}% ASIGNADO
                    </span>
                  </div>

                  <div className="flex flex-col gap-1 w-full">
                    <span
                      className="font-space font-bold text-xs tracking-wider"
                      style={{ color: chest.color }}
                    >
                      {chest.name.toUpperCase()}
                    </span>
                    <div className="font-space font-bold text-2xl text-on-surface tracking-tight">
                      $
                      {chest.balance.toLocaleString("en-US", {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}{" "}
                      G
                    </div>
                    <span className="font-space text-[10px] text-outline group-hover:text-on-surface-variant transition-colors">
                      Click para editar cofre
                    </span>
                  </div>

                  {/* Segmented Gauge */}
                  <div className="flex flex-col gap-1 w-full">
                    <div className="flex justify-between font-space font-bold text-[10px] tracking-wider text-outline">
                      <span>{statusLabel}</span>
                      <span>{chest.percentage}% / 100%</span>
                    </div>
                    <div className="w-full h-2 bg-surface-container-lowest overflow-hidden">
                      <div
                        className="h-full transition-all duration-500"
                        style={{
                          width: `${Math.min(100, Math.max(0, chest.percentage))}%`,
                          backgroundColor: chest.color,
                          boxShadow: `0 0 8px ${chest.color}`,
                        }}
                      />
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>

      {showForm && (
        <ChestForm
          colors={colors}
          availablePercentage={availablePercentage}
          chest={editingChest ?? undefined}
          onSubmit={handleSubmit}
          onDelete={editingChest ? handleDelete : undefined}
          onCancel={closeForm}
        />
      )}
    </>
  );
}

export default ChestsView;
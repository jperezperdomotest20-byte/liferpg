import { useState } from "react";
import type { NewShopReward, ShopReward } from "../hooks/useShop";
import { SHOP_TIERS, type ShopTierSpec } from "../utils/questBalance";

interface ShopViewProps {
  rewards: ShopReward[];
  adventurerGold: number;
  loading: boolean;
  onAddReward: (input: NewShopReward) => Promise<{ error: string | null }>;
  onRedeemReward: (reward: ShopReward) => Promise<{ error: string | null }>;
  onDeleteReward: (id: string) => Promise<void>;
}

function ShopView({
  rewards,
  adventurerGold,
  loading,
  onAddReward,
  onRedeemReward,
  onDeleteReward,
}: ShopViewProps) {
  const [showForm, setShowForm] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [tier, setTier] = useState<ShopTierSpec["tier"]>("pequena");
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!title.trim()) {
      setError("Escribí el nombre de la recompensa real");
      return;
    }
    await onAddReward({
      title: title.trim(),
      description: description.trim() || undefined,
      tier,
    });
    setTitle("");
    setDescription("");
    setShowForm(false);
  }

  async function handleRedeem(reward: ShopReward) {
    setError(null);
    setFeedback(null);
    const res = await onRedeemReward(reward);
    if (res.error) {
      setError(res.error);
    } else {
      setFeedback(`¡Canjeaste "${reward.title}" por ${reward.cost} G! Disfrútalo.`);
      setTimeout(() => setFeedback(null), 4000);
    }
  }

  return (
    <section className="bg-surface-container-lowest border border-outline-variant/60 p-4 lg:p-6 shadow-xl flex flex-col gap-4">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-outline-variant/40">
        <div className="flex items-center gap-2.5">
          <span className="material-symbols-outlined text-primary text-[22px]">
            storefront
          </span>
          <div>
            <h2 className="font-space font-bold text-lg text-primary tracking-wide">
              TIENDA DEL AVENTURERO
            </h2>
            <p className="font-space font-bold text-[10px] tracking-widest text-on-surface-variant">
              CANJEÁ TU ORO POR RECOMPENSAS REALES · DISPONIBLE:{" "}
              <span className="text-primary">{adventurerGold} G</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowForm((prev) => !prev)}
          className="self-start sm:self-auto flex items-center gap-1.5 px-3 py-1.5 bg-surface-container border border-secondary/50 text-secondary hover:bg-surface-container-high hover:border-secondary transition-colors font-space font-bold text-xs tracking-wider cursor-pointer"
        >
          <span className="material-symbols-outlined text-[16px]">add</span>
          NUEVA RECOMPENSA
        </button>
      </div>

      {/* Inline Add Reward Form */}
      {showForm && (
        <form
          onSubmit={handleCreate}
          className="bg-surface-container border border-primary/50 p-4 space-y-3"
        >
          <div className="font-space font-bold text-xs text-primary">
            ✨ CREAR RECOMPENSA CALIBRADA
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej: Noche de pizza, comprar libro..."
              maxLength={70}
              className="bg-surface-container-high border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-secondary focus:outline-none"
            />
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Detalle opcional..."
              maxLength={100}
              className="bg-surface-container-high border border-outline-variant px-3 py-2 text-sm text-on-surface focus:border-secondary focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
            {SHOP_TIERS.map((t) => {
              const selected = tier === t.tier;
              return (
                <button
                  key={t.tier}
                  type="button"
                  onClick={() => setTier(t.tier)}
                  className={`p-2.5 border text-left transition-all cursor-pointer ${
                    selected
                      ? "bg-primary text-on-primary border-primary"
                      : "bg-surface-container-lowest border-outline-variant text-on-surface hover:border-secondary"
                  }`}
                >
                  <div className="flex justify-between items-center font-space font-bold text-xs mb-0.5">
                    <span>{t.label}</span>
                    <span>{t.cost} G</span>
                  </div>
                  <div
                    className={`text-[10px] ${
                      selected ? "text-on-primary/80" : "text-outline"
                    }`}
                  >
                    {t.hint}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowForm(false)}
              className="px-4 py-1.5 bg-surface-container-lowest border border-outline-variant text-on-surface-variant font-space text-xs cursor-pointer"
            >
              CANCELAR
            </button>
            <button
              type="submit"
              className="px-4 py-1.5 bg-primary text-on-primary font-space font-bold text-xs cursor-pointer"
            >
              GUARDAR EN TIENDA
            </button>
          </div>
        </form>
      )}

      {feedback && (
        <div className="bg-secondary/15 border border-secondary px-3 py-2 text-secondary text-xs font-space font-bold">
          🎉 {feedback}
        </div>
      )}

      {error && (
        <div className="bg-error-container/70 border border-error px-3 py-2 text-on-error-container text-xs font-space">
          ⚠ {error}
        </div>
      )}

      {loading && (
        <div className="font-space text-xs text-on-surface-variant text-center py-6 animate-pulse">
          Abriendo mostrador de recompensas...
        </div>
      )}

      {!loading && rewards.length === 0 && (
        <div className="text-on-surface-variant text-sm text-center py-8 font-space bg-surface-container border border-outline-variant/30">
          🛒 Todavía no cargaste recompensas personales. Creá la primera arriba.
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {rewards.map((reward) => {
          const canAfford = adventurerGold >= reward.cost;
          return (
            <article
              key={reward.id}
              className={`bg-surface-container border p-4 flex flex-col justify-between gap-4 transition-colors ${
                canAfford
                  ? "border-primary/60 hover:bg-surface-container-high"
                  : "border-outline-variant/40 opacity-85"
              }`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2">
                  <span className="font-space font-bold text-xs px-2 py-0.5 bg-primary text-on-primary">
                    {reward.cost} G
                  </span>
                  <div className="flex items-center gap-2">
                    {reward.times_redeemed > 0 && (
                      <span className="font-space text-[10px] text-secondary">
                        Canjeado ×{reward.times_redeemed}
                      </span>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteReward(reward.id)}
                      className="text-outline hover:text-error font-space text-xs cursor-pointer"
                      title="Eliminar recompensa"
                    >
                      ✕
                    </button>
                  </div>
                </div>
                <h3 className="font-space font-bold text-sm text-on-surface mb-1">
                  {reward.title}
                </h3>
                {reward.description && (
                  <p className="text-xs text-on-surface-variant">
                    {reward.description}
                  </p>
                )}
              </div>

              <button
                type="button"
                disabled={!canAfford}
                onClick={() => handleRedeem(reward)}
                className={`w-full py-2 font-space font-bold text-xs tracking-wider transition-all ${
                  canAfford
                    ? "bg-secondary text-on-secondary hover:brightness-110 cursor-pointer shadow-[0_0_12px_rgba(93,230,255,0.25)]"
                    : "bg-surface-container-lowest border border-outline-variant/40 text-outline cursor-not-allowed"
                }`}
              >
                {canAfford
                  ? "✦ CANJEAR RECOMPENSA"
                  : `FALTAN ${reward.cost - adventurerGold} G`}
              </button>
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default ShopView;

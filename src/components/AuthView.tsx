import { useState } from "react";
import { supabase } from "../supabaseClient";

type Mode = "login" | "register";

function PixelSoulHeart({ className = "w-8 h-8" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      shapeRendering="crispEdges"
      className={className}
      aria-hidden="true"
    >
      {/* Golden pixel frame corners */}
      <rect x="2" y="2" width="4" height="2" fill="#ffe285" />
      <rect x="10" y="2" width="4" height="2" fill="#ffe285" />
      <rect x="1" y="4" width="6" height="2" fill="#ff3b5c" />
      <rect x="9" y="4" width="6" height="2" fill="#ff3b5c" />
      <rect x="1" y="6" width="14" height="3" fill="#ff3b5c" />
      <rect x="2" y="9" width="12" height="2" fill="#e11d48" />
      <rect x="4" y="11" width="8" height="2" fill="#e11d48" />
      <rect x="6" y="13" width="4" height="2" fill="#be123c" />
      {/* Highlights */}
      <rect x="2" y="4" width="2" height="2" fill="#ffe285" />
      <rect x="3" y="5" width="2" height="2" fill="#5de6ff" />
      <rect x="11" y="5" width="2" height="1" fill="#ffa6b8" />
    </svg>
  );
}

function AuthView() {
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [bgmEnabled, setBgmEnabled] = useState(true);
  const [showHelp, setShowHelp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      if (mode === "register") {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;

        setMessage(
          `Te enviamos un email a ${email}. Revisá tu bandeja (y spam) para confirmar tu cuenta.`
        );
      } else {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (error) throw error;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error desconocido");
    } finally {
      setLoading(false);
    }
  }

  function switchMode(targetMode?: Mode) {
    const next = targetMode ?? (mode === "login" ? "register" : "login");
    setMode(next);
    setError(null);
    setMessage(null);
    setPassword("");
  }

  return (
    <div className="bg-surface-container-lowest font-geist text-on-surface antialiased min-h-screen flex flex-col">
      {/* Top HUD Header */}
      <header className="fixed top-0 left-0 w-full z-50 bg-surface-container-lowest/90 backdrop-blur-md border-b border-outline-variant/40">
        <div className="h-16 max-w-7xl mx-auto px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 sm:gap-4">
            <PixelSoulHeart className="h-8 w-8 drop-shadow-[0_0_8px_rgba(255,59,92,0.5)]" />
            <span className="font-space font-bold text-lg tracking-wider text-primary">
              LIFERPG
            </span>
            <div className="hidden md:flex items-center gap-2 pl-3 border-l border-outline-variant/50">
              <span className="font-space font-bold text-[10px] tracking-widest px-2 py-0.5 bg-surface-container-high text-secondary border border-secondary/30">
                LV 1 AVENTURERO
              </span>
              <span className="font-space font-bold text-[10px] tracking-widest px-2 py-0.5 bg-surface-container-high text-primary border border-primary/30">
                ORO: 0G
              </span>
            </div>
          </div>

          <nav className="hidden lg:flex items-center gap-6">
            <button
              type="button"
              onClick={() => switchMode("login")}
              className={`font-space text-xs tracking-wider transition-colors cursor-pointer ${
                mode === "login"
                  ? "text-primary font-bold border-b-2 border-primary pb-0.5"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              ACCESO
            </button>
            <button
              type="button"
              onClick={() => switchMode("register")}
              className={`font-space text-xs tracking-wider transition-colors cursor-pointer ${
                mode === "register"
                  ? "text-primary font-bold border-b-2 border-primary pb-0.5"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              REGISTRO
            </button>
            <button
              type="button"
              onClick={() => setShowHelp((prev) => !prev)}
              className={`font-space text-xs tracking-wider transition-colors cursor-pointer ${
                showHelp
                  ? "text-secondary font-bold"
                  : "text-on-surface-variant hover:text-on-surface"
              }`}
            >
              GUÍA
            </button>
          </nav>

          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Audio Toggle"
              onClick={() => setBgmEnabled((prev) => !prev)}
              className="flex items-center gap-1.5 px-2.5 py-1 bg-surface-container border border-outline-variant/60 text-on-surface hover:bg-surface-container-high transition-colors cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px] text-secondary">
                {bgmEnabled ? "volume_up" : "volume_off"}
              </span>
              <span className="font-space font-bold text-[10px] tracking-widest hidden sm:inline text-secondary">
                BGM: {bgmEnabled ? "ON" : "OFF"}
              </span>
            </button>
            <div className="w-8 h-8 rounded-full bg-primary flex items-center justify-center shadow-[0_0_10px_rgba(255,226,133,0.4)]">
              <span className="material-symbols-outlined text-on-primary text-[18px]">
                person
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Portal Canvas */}
      <main className="w-full flex-1 pt-16 bg-surface-container-lowest">
        <div className="flex flex-col w-full relative overflow-hidden py-8 lg:py-10 items-center justify-center min-h-[calc(100vh-4rem)]">
          {/* Retro CRT Scanline & Cosmic Dust Ambient Background */}
          <div className="absolute inset-0 pointer-events-none opacity-40 bg-[linear-gradient(rgba(18,14,36,0)_50%,rgba(5,4,10,0.75)_50%)] bg-[length:100%_4px] z-0" />
          <div className="absolute -top-32 left-1/2 -translate-x-1/2 w-[700px] h-[500px] bg-secondary/10 rounded-full blur-[140px] pointer-events-none" />
          <div className="absolute -bottom-24 left-1/2 -translate-x-1/2 w-[600px] h-[350px] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />

          {/* Ambient Pixel Dust Sparkles */}
          <div className="absolute inset-0 pointer-events-none z-0">
            <div className="absolute top-1/4 left-12 w-1.5 h-1.5 bg-secondary animate-pulse shadow-[0_0_8px_#5de6ff]" />
            <div className="absolute top-1/3 right-16 w-2 h-2 bg-primary animate-ping shadow-[0_0_10px_#ffe285]" />
            <div className="absolute bottom-1/4 left-1/4 w-1 h-1 bg-secondary shadow-[0_0_6px_#5de6ff]" />
            <div className="absolute top-2/3 right-1/4 w-1.5 h-1.5 bg-primary/70 animate-pulse shadow-[0_0_8px_#ffe285]" />
            <div className="absolute top-16 right-1/3 w-1 h-1 bg-tertiary shadow-[0_0_4px_#e9dfff]" />
          </div>

          <div className="relative z-10 w-full max-w-xl px-4 flex flex-col items-center">
            {/* Top Floating RPG SOUL Header */}
            <div className="flex flex-col items-center text-center mb-6">
              <div className="relative group mb-3 cursor-pointer">
                <div className="absolute -inset-3 bg-secondary/20 rounded-full blur-md group-hover:bg-primary/30 transition-all duration-300" />
                <div className="relative w-16 h-16 sm:w-20 sm:h-20 bg-surface-container-high border-2 border-secondary/60 flex items-center justify-center shadow-[0_0_24px_rgba(93,230,255,0.35)] transition-transform duration-200 hover:scale-105">
                  <PixelSoulHeart className="w-11 h-11 sm:w-13 sm:h-13 filter drop-shadow-[0_2px_10px_rgba(255,226,133,0.65)]" />
                </div>
              </div>

              <div className="flex items-center gap-1.5 font-space font-bold text-[10px] tracking-widest text-secondary mb-1">
                <span>◆</span>
                <span>REINO DE LAS MONEDAS</span>
                <span>◆</span>
              </div>
              <h1 className="font-pixel text-2xl sm:text-3xl text-primary drop-shadow-[0_0_12px_rgba(255,226,133,0.5)] tracking-wider">
                LIFERPG
              </h1>
              <p className="font-space font-bold text-xs tracking-wider text-on-surface-variant flex items-center gap-1.5 mt-1.5">
                <span className="text-primary">✦</span>
                <span>
                  {mode === "login"
                    ? "PORTAL DE REINCORPORACIÓN"
                    : "CREACIÓN DE AVENTURERO"}
                </span>
                <span className="text-primary">✦</span>
              </p>
            </div>

            {/* Guide Drawer (toggleable from GUÍA / F1 AYUDA) */}
            {showHelp && (
              <div className="w-full bg-surface-container-high/95 border-2 border-secondary p-3 mb-4 shadow-[0_0_18px_rgba(93,230,255,0.2)] flex items-start gap-3">
                <span className="material-symbols-outlined text-secondary text-[20px] shrink-0">
                  menu_book
                </span>
                <div className="flex-1 text-xs text-on-surface space-y-1">
                  <div className="font-space font-bold text-secondary tracking-wider">
                    [ PERGAMINO DE AYUDA ]
                  </div>
                  <p className="text-on-surface-variant leading-relaxed">
                    Organizá tus ingresos en cofres por porcentaje, registrá gastos y deudas en el Libro Contable y subí de nivel cumpliendo misiones.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowHelp(false)}
                  className="text-on-surface-variant hover:text-primary font-space text-xs cursor-pointer"
                >
                  ✕
                </button>
              </div>
            )}

            {/* Alert / Resurrect Notification Banner */}
            {message && (
              <div className="w-full bg-surface-container-high/90 border-2 border-primary p-3 mb-4 shadow-[0_0_16px_rgba(255,226,133,0.2)] flex items-start gap-3">
                <div className="w-7 h-7 bg-primary text-on-primary flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[18px]">
                    mark_email_unread
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-space font-bold text-[10px] text-primary tracking-wider">
                      [ ⚠ REVISÁ TU EMAIL ]
                    </span>
                    <span className="font-space font-bold text-[10px] text-secondary">
                      AVISO #084
                    </span>
                  </div>
                  <p className="text-xs text-on-surface mt-0.5 leading-snug">
                    {message}
                  </p>
                </div>
              </div>
            )}

            {/* Retro Dialogue Card Frame */}
            <div className="w-full bg-surface-container-lowest border-2 border-primary/80 shadow-[0_0_32px_rgba(93,230,255,0.18)] p-4 sm:p-6 relative">
              {/* Stepped HUD Tag */}
              <div className="flex items-center justify-between mb-5 bg-surface-container-low border border-outline-variant/50 px-3 py-1.5">
                <div className="flex items-center gap-1.5 text-secondary font-space font-bold text-[10px] tracking-widest">
                  <span className="material-symbols-outlined text-[14px]">
                    terminal
                  </span>
                  <span>
                    {mode === "login"
                      ? "ESTADO: ESPERANDO AVENTURERO"
                      : "ESTADO: FORJANDO PERSONAJE"}
                  </span>
                </div>
                <span className="font-space font-bold text-[10px] tracking-widest text-primary">
                  SLOT 01
                </span>
              </div>

              {/* Authentication Form */}
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Field 1: Email */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      className="font-space font-bold text-xs tracking-wider text-primary flex items-center gap-1.5"
                      htmlFor="hero-email"
                    >
                      <span className="material-symbols-outlined text-[16px] text-secondary">
                        key
                      </span>
                      EMAIL DE AVENTURERO
                    </label>
                    <span className="font-space font-bold text-[10px] tracking-widest text-on-surface-variant">
                      REQ
                    </span>
                  </div>
                  <div className="relative bg-surface-container-high border border-outline-variant/70 focus-within:border-secondary focus-within:bg-surface-container-highest transition-colors">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-secondary">
                      <span className="material-symbols-outlined text-[18px]">
                        alternate_email
                      </span>
                    </div>
                    <input
                      id="hero-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      placeholder="tu.heroe@gremio.com"
                      className="w-full pl-10 pr-4 py-2.5 bg-transparent text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:text-primary tracking-wide"
                    />
                  </div>
                </div>

                {/* Field 2: Password */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label
                      className="font-space font-bold text-xs tracking-wider text-primary flex items-center gap-1.5"
                      htmlFor="hero-pass"
                    >
                      <span className="material-symbols-outlined text-[16px] text-secondary">
                        shield
                      </span>
                      PALABRA DE PODER (CLAVE)
                    </label>
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      className="font-space font-bold text-[10px] tracking-widest text-secondary hover:text-primary transition-colors focus:outline-none cursor-pointer"
                    >
                      {showPassword ? "[ OCULTAR ]" : "[ MOSTRAR ]"}
                    </button>
                  </div>
                  <div className="relative bg-surface-container-high border border-outline-variant/70 focus-within:border-secondary focus-within:bg-surface-container-highest transition-colors">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-secondary">
                      <span className="material-symbols-outlined text-[18px]">
                        lock
                      </span>
                    </div>
                    <input
                      id="hero-pass"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required
                      minLength={6}
                      placeholder="Mínimo 6 caracteres"
                      className="w-full pl-10 pr-4 py-2.5 bg-transparent text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:text-primary tracking-widest"
                    />
                  </div>
                </div>

                {/* Options Row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                  <label className="inline-flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-4 h-4 bg-surface-container-high border border-outline-variant peer-checked:bg-primary peer-checked:border-primary flex items-center justify-center transition-colors">
                      {rememberMe && (
                        <span className="material-symbols-outlined text-[14px] text-on-primary font-bold">
                          check
                        </span>
                      )}
                    </div>
                    <span className="font-space font-bold text-[10px] tracking-widest text-on-surface peer-checked:text-primary">
                      GUARDAR ESTADO (RECORDAR)
                    </span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowHelp(true)}
                    className="font-space font-bold text-[10px] tracking-widest text-secondary hover:text-primary transition-colors text-right cursor-pointer"
                  >
                    ¿Perdiste tu llave?
                  </button>
                </div>

                {/* Error Feedback */}
                {error && (
                  <div className="bg-error-container/70 border border-error px-3 py-2 text-on-error-container text-xs font-space">
                    ⚠ {error}
                  </div>
                )}

                {/* Master Command Button (Primary CTA) */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={loading}
                    className="group relative w-full py-3.5 px-4 bg-primary text-on-primary font-space font-bold text-sm tracking-wider flex items-center justify-center gap-2 shadow-[0_4px_0_#98907b] hover:shadow-[0_2px_0_#98907b] hover:translate-y-0.5 active:translate-y-1 active:shadow-none disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-75 cursor-pointer"
                  >
                    <span
                      className="material-symbols-outlined text-[20px] text-error-container group-hover:scale-125 transition-transform"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      favorite
                    </span>
                    <span>
                      {loading
                        ? "CARGANDO..."
                        : mode === "login"
                        ? "INICIAR SESIÓN"
                        : "CREAR PERSONAJE"}
                    </span>
                    <span className="font-space font-bold text-[10px] tracking-widest px-1.5 py-0.5 bg-surface-container-lowest text-primary">
                      ENTER
                    </span>
                  </button>
                </div>
              </form>

              {/* Alternate Mode Switch */}
              <div className="text-center py-2.5 px-3 mt-4 bg-surface-container-low border border-outline-variant/40">
                <span className="text-xs text-on-surface-variant">
                  {mode === "login"
                    ? "¿Aún no forjaste tu destino?"
                    : "¿Ya tenés un personaje activo?"}
                </span>
                <button
                  type="button"
                  onClick={() => switchMode()}
                  className="inline-block ml-1.5 font-space font-bold text-[11px] tracking-wider text-secondary hover:text-primary transition-colors underline cursor-pointer"
                >
                  {mode === "login"
                    ? "CREAR PERSONAJE NUEVO →"
                    : "VOLVER AL PORTAL →"}
                </button>
              </div>

              {/* Gamification & XP Bonus Ribbon */}
              <div className="mt-4 pt-3 border-t border-outline-variant/40 flex flex-col sm:flex-row items-center justify-between gap-2 px-1 text-on-surface-variant">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[16px] text-secondary">
                    military_tech
                  </span>
                  <span className="font-space font-bold text-[10px] tracking-widest text-secondary">
                    +50 EXP POR CONEXIÓN DIARIA
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-accent-ruby rounded-full animate-ping" />
                  <span className="font-space font-bold text-[10px] tracking-widest text-primary">
                    RACHA: 7 DÍAS INVICTO
                  </span>
                </div>
              </div>
            </div>

            {/* Retro Terminal Status Line */}
            <div className="mt-5 flex items-center justify-center gap-4 font-space font-bold text-[10px] tracking-widest text-on-surface-variant">
              <button
                type="button"
                onClick={() => setShowHelp((prev) => !prev)}
                className="hover:text-primary transition-colors cursor-pointer"
              >
                [ F1 AYUDA ]
              </button>
              <span className="text-outline-variant">•</span>
              <button
                type="button"
                onClick={() => switchMode("register")}
                className="hover:text-secondary transition-colors cursor-pointer"
              >
                [ NUEVA PARTIDA ]
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className="w-full bg-surface-container-lowest border-t border-outline-variant/40 py-4">
        <div className="max-w-7xl mx-auto px-4 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-2 font-space font-bold text-[10px] tracking-widest text-on-surface-variant">
          <div>© 2025 LIFERPG — TUS FINANZAS, TU AVENTURA [V 1.0.4]</div>
          <div className="flex items-center gap-1.5">
            <span className="inline-block w-2 h-2 rounded-full bg-secondary animate-pulse" />
            <span>SERVIDOR: DARK WORLD [ACTIVO]</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

export default AuthView;
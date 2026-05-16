export function SplashScreen() {
  return (
    <div
      className="fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-gradient-hero"
      style={{ animation: "splashFadeIn 200ms ease-out" }}
    >
      <div className="flex items-center gap-3">
        <div className="w-16 h-16 rounded-2xl bg-card/10 backdrop-blur-sm flex items-center justify-center text-3xl shadow-elegant ring-1 ring-gold/40">
          📖
        </div>
        <span className="font-serif text-2xl font-bold text-primary-foreground">
          Viva Leitura
        </span>
      </div>
      <div className="mt-8 h-1 w-32 overflow-hidden rounded-full bg-card/10">
        <div
          className="h-full w-1/2 rounded-full bg-gold"
          style={{ animation: "splashPulse 1.2s ease-in-out infinite" }}
        />
      </div>
      <style>{`
        @keyframes splashFadeIn { from { opacity: 0 } to { opacity: 1 } }
        @keyframes splashPulse {
          0% { transform: translateX(-100%) }
          100% { transform: translateX(300%) }
        }
      `}</style>
    </div>
  );
}

export function FocusOverlay({ running, timeMode, onFocus }: { running: boolean; timeMode: boolean; onFocus: () => void }) {
  return (
    <button
      type="button"
      onClick={onFocus}
      className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-lg bg-bg/70 text-fg backdrop-blur-sm"
    >
      <span className="text-lg">{running ? "Devam etmek için tıkla" : "Başlamak için tıkla veya yazmaya başla"}</span>
      {running && timeMode && (
        <span role="alert" className="text-sm text-err">
          Süre işlemeye devam ediyor!
        </span>
      )}
    </button>
  );
}

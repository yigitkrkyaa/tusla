export function Timer({ label, visible }: { label: string; visible: boolean }) {
  return (
    <div aria-live="off" className={`h-10 text-3xl font-semibold text-main tabular-nums ${visible ? "" : "invisible"}`}>
      {label}
    </div>
  );
}

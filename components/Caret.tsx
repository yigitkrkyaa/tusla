export function Caret({ x, y, height, blink }: { x: number; y: number; height: number; blink: boolean }) {
  return (
    <span
      aria-hidden
      className="caret"
      data-blink={blink}
      style={{ height, transform: `translate3d(${x}px, ${y}px, 0)` }}
    />
  );
}

import { useEffect, useState } from "react";

export function Visualizer({ active }: { active: boolean }) {
  const [bars, setBars] = useState<number[]>(Array(48).fill(0.1));

  useEffect(() => {
    const id = setInterval(() => {
      setBars((b) =>
        b.map((_, i) => {
          if (!active) return Math.max(0.05, Math.random() * 0.15);
          // bell curve-ish
          const center = 24;
          const dist = Math.abs(i - center) / center;
          const base = (1 - dist * 0.7) * (0.5 + Math.random() * 0.5);
          return Math.max(0.1, base);
        })
      );
    }, 90);
    return () => clearInterval(id);
  }, [active]);

  return (
    <div className="glass-panel rounded-2xl p-4">
      <div className="flex items-end justify-between gap-1 h-20">
        {bars.map((h, i) => {
          const t = i / bars.length;
          const color =
            t < 0.5
              ? `oklch(0.75 0.22 ${240 - t * 40})`
              : `oklch(0.72 0.27 ${300 + (t - 0.5) * 100})`;
          return (
            <div
              key={i}
              className="flex-1 rounded-t transition-all duration-100"
              style={{
                height: `${h * 100}%`,
                background: `linear-gradient(to top, ${color}, oklch(1 0 0 / 80%))`,
                boxShadow: `0 0 6px ${color}`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}

import { useState } from "react";
import { motion } from "framer-motion";

interface MixerProps {
  crossfade: number; // 0..100 (0=A, 100=B)
  setCrossfade: (v: number) => void;
  master: number;
  setMaster: (v: number) => void;
}

export function Mixer({ crossfade, setCrossfade, master, setMaster }: MixerProps) {
  const [eq, setEq] = useState({ a: { bass: 50, mid: 50, treble: 50 }, b: { bass: 50, mid: 50, treble: 50 } });

  return (
    <div className="glass-panel rounded-2xl p-5 flex flex-col gap-5 h-full">
      <div className="text-center">
        <div className="text-xs uppercase tracking-[0.3em] text-muted-foreground">Mixer</div>
        <div className="text-lg font-black bg-gradient-to-r from-[var(--neon-blue)] via-[var(--neon-purple)] to-[var(--neon-pink)] bg-clip-text text-transparent">
          CONSOLE
        </div>
      </div>

      {/* Master */}
      <div>
        <div className="flex justify-between text-[10px] uppercase tracking-widest text-muted-foreground mb-1">
          <span>Master</span>
          <span>{master}%</span>
        </div>
        <input
          type="range" min={0} max={100} value={master}
          onChange={(e) => setMaster(parseInt(e.target.value))}
          className="dj-slider purple w-full"
        />
      </div>

      {/* EQ knobs */}
      <div className="grid grid-cols-2 gap-4">
        <EqColumn label="A" color="var(--neon-blue)" values={eq.a} onChange={(k, v) => setEq({ ...eq, a: { ...eq.a, [k]: v } })} />
        <EqColumn label="B" color="var(--neon-pink)" values={eq.b} onChange={(k, v) => setEq({ ...eq, b: { ...eq.b, [k]: v } })} />
      </div>

      {/* Crossfader */}
      <div className="mt-auto">
        <div className="flex justify-between text-[10px] uppercase tracking-widest mb-2">
          <span style={{ color: "var(--neon-blue)" }}>◀ A</span>
          <span className="text-muted-foreground">Crossfader</span>
          <span style={{ color: "var(--neon-pink)" }}>B ▶</span>
        </div>
        <input
          type="range" min={0} max={100} value={crossfade}
          onChange={(e) => setCrossfade(parseInt(e.target.value))}
          className="crossfader dj-slider purple w-full"
        />
        <div className="flex justify-between mt-2 gap-1">
          {[...Array(20)].map((_, i) => {
            const pos = (i / 19) * 100;
            const lit = Math.abs(pos - crossfade) < 8;
            return (
              <div
                key={i}
                className="flex-1 h-1 rounded-full transition-all"
                style={{
                  background: lit ? "var(--neon-purple)" : "oklch(0.25 0.04 280)",
                  boxShadow: lit ? "0 0 8px var(--neon-purple)" : undefined,
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

function EqColumn({
  label, color, values, onChange,
}: {
  label: string;
  color: string;
  values: { bass: number; mid: number; treble: number };
  onChange: (key: "bass" | "mid" | "treble", v: number) => void;
}) {
  return (
    <div className="flex flex-col gap-3 items-center">
      <div className="text-xs font-bold" style={{ color }}>{label}</div>
      {(["treble", "mid", "bass"] as const).map((k) => (
        <Knob key={k} label={k.toUpperCase()} value={values[k]} color={color} onChange={(v) => onChange(k, v)} />
      ))}
    </div>
  );
}

function Knob({ label, value, color, onChange }: { label: string; value: number; color: string; onChange: (v: number) => void }) {
  // value 0..100 -> rotation -135..135
  const rotation = -135 + (value / 100) * 270;
  return (
    <div className="flex flex-col items-center gap-1">
      <motion.div
        className="relative w-10 h-10 rounded-full cursor-pointer select-none"
        style={{
          background: "radial-gradient(circle at 30% 30%, oklch(0.3 0.04 280), oklch(0.15 0.03 280))",
          border: `1px solid ${color}`,
          boxShadow: `0 0 8px ${color}`,
        }}
        onWheel={(e) => {
          e.preventDefault();
          const delta = e.deltaY < 0 ? 5 : -5;
          onChange(Math.max(0, Math.min(100, value + delta)));
        }}
        onClick={(e) => {
          // simple click toggle: shift increments, else decrements
          const delta = e.shiftKey ? 10 : -10;
          onChange(Math.max(0, Math.min(100, value + delta)));
        }}
      >
        <div
          className="absolute top-1/2 left-1/2 origin-bottom"
          style={{
            width: 2, height: 14, marginLeft: -1, marginTop: -14,
            background: color, boxShadow: `0 0 4px ${color}`,
            transform: `rotate(${rotation}deg)`,
            transformOrigin: "bottom center",
          }}
        />
      </motion.div>
      <div className="text-[9px] tracking-widest text-muted-foreground">{label}</div>
    </div>
  );
}

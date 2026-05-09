import { motion } from "framer-motion";
import { useEffect, useState, useRef } from "react";
import { Play, Pause, Square, Disc3, Repeat, MapPin } from "lucide-react";
import { useYouTubePlayer } from "@/hooks/useYouTubePlayer";
import { extractVideoId, formatTime } from "@/utils/youtube";

interface DeckProps {
  side: "A" | "B";
  deckVolume: number; // 0..100 from crossfader+master
  registerToggle: (fn: () => void) => void;
}

export function Deck({ side, deckVolume, registerToggle }: DeckProps) {
  const playerId = `yt-player-${side}`;
  const { state, load, play, pause, stop, seek, setVolume, setRate, toggle } = useYouTubePlayer(playerId);
  const [url, setUrl] = useState("");
  const [localVol, setLocalVol] = useState(80);
  const [rate, setRateLocal] = useState(1);
  const [loop, setLoop] = useState(false);
  const [cue, setCue] = useState<number | null>(null);
  const [urlError, setUrlError] = useState<string | null>(null);

  const isA = side === "A";
  const accent = isA ? "neon-blue" : "neon-pink";
  const accentVar = isA ? "var(--neon-blue)" : "var(--neon-pink)";
  const sliderClass = isA ? "" : "pink";

  // Apply final volume = local * deckVolume from mixer
  useEffect(() => {
    setVolume((localVol * deckVolume) / 100);
  }, [localVol, deckVolume, setVolume]);

  useEffect(() => {
    setRate(rate);
  }, [rate, setRate]);

  // Loop
  useEffect(() => {
    if (!loop) return;
    if (state.duration > 0 && state.currentTime >= state.duration - 0.3) {
      seek(0);
      play();
    }
  }, [loop, state.currentTime, state.duration, seek, play]);

  // Register toggle
  const toggleRef = useRef(toggle);
  toggleRef.current = toggle;
  useEffect(() => {
    registerToggle(() => toggleRef.current());
  }, [registerToggle]);

  const handleLoad = () => {
    const id = extractVideoId(url);
    if (!id) {
      setUrlError("Invalid YouTube URL");
      return;
    }
    setUrlError(null);
    load(id);
  };

  // VU meter (simulated)
  const [meter, setMeter] = useState(0);
  useEffect(() => {
    const id = setInterval(() => {
      if (state.playing) {
        const target = (localVol * deckVolume) / 100;
        setMeter(target * (0.5 + Math.random() * 0.5));
      } else {
        setMeter((m) => m * 0.85);
      }
    }, 80);
    return () => clearInterval(id);
  }, [state.playing, localVol, deckVolume]);

  const progress = state.duration > 0 ? (state.currentTime / state.duration) * 100 : 0;

  return (
    <div className="glass-panel rounded-2xl p-5 flex flex-col gap-4 w-full">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span
            className="text-2xl font-black tracking-widest"
            style={{ color: accentVar, textShadow: `0 0 12px ${accentVar}` }}
          >
            DECK {side}
          </span>
        </div>
        <div className="flex gap-1">
          {[...Array(8)].map((_, i) => {
            const active = (meter / 100) * 8 > i;
            const danger = i >= 6;
            return (
              <div
                key={i}
                className="w-1.5 h-5 rounded-sm transition-all"
                style={{
                  background: active
                    ? danger ? "var(--neon-pink)" : accentVar
                    : "oklch(0.25 0.04 280)",
                  boxShadow: active ? `0 0 6px ${danger ? "var(--neon-pink)" : accentVar}` : undefined,
                }}
              />
            );
          })}
        </div>
      </div>

      {/* URL input */}
      <div className="flex gap-2">
        <input
          type="text"
          placeholder="Paste YouTube URL..."
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleLoad()}
          className="flex-1 bg-input/60 border border-border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 placeholder:text-muted-foreground"
          style={{ ['--tw-ring-color' as any]: accentVar }}
        />
        <button
          onClick={handleLoad}
          className="px-4 py-2 rounded-lg font-semibold text-sm transition-all hover:scale-105"
          style={{
            background: accentVar,
            color: "oklch(0.12 0.03 280)",
            boxShadow: `0 0 12px ${accentVar}`,
          }}
        >
          LOAD
        </button>
      </div>
      {(urlError || state.error) && (
        <div className="text-xs text-destructive">{urlError || state.error}</div>
      )}

      {/* Vinyl + info */}
      <div className="flex gap-4 items-center">
        <div className="relative w-32 h-32 shrink-0">
          <motion.div
            className={`absolute inset-0 rounded-full vinyl-spin ${state.playing ? "" : "vinyl-paused"}`}
            style={{
              background: `conic-gradient(from 0deg, oklch(0.1 0.02 280), oklch(0.2 0.04 280), oklch(0.1 0.02 280))`,
              border: `2px solid ${accentVar}`,
              boxShadow: `0 0 20px ${accentVar}, inset 0 0 20px oklch(0 0 0 / 80%)`,
            }}
          >
            <div className="absolute inset-3 rounded-full border border-border/60" />
            <div className="absolute inset-6 rounded-full border border-border/40" />
            <div className="absolute inset-10 rounded-full border border-border/30" />
            <div
              className="absolute top-1/2 left-1/2 w-12 h-12 -translate-x-1/2 -translate-y-1/2 rounded-full overflow-hidden"
              style={{ border: `2px solid ${accentVar}` }}
            >
              {state.thumbnail ? (
                <img src={state.thumbnail} alt="" className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center bg-card">
                  <Disc3 size={20} style={{ color: accentVar }} />
                </div>
              )}
            </div>
          </motion.div>
        </div>

        <div className="flex-1 min-w-0">
          <div className="text-sm font-semibold truncate">{state.title || "No track loaded"}</div>
          <div className="text-xs text-muted-foreground mt-1">
            {formatTime(state.currentTime)} / {formatTime(state.duration)}
          </div>
          {/* Hidden iframe */}
          <div className="mt-2 overflow-hidden rounded h-0 w-0 opacity-0 pointer-events-none">
            <div id={playerId} />
          </div>

          {/* Progress / seek */}
          <div className="mt-3">
            <div className="relative h-2 bg-input rounded-full overflow-hidden">
              <div
                className="absolute inset-y-0 left-0 transition-all"
                style={{ width: `${progress}%`, background: accentVar, boxShadow: `0 0 8px ${accentVar}` }}
              />
            </div>
            <input
              type="range"
              min={0}
              max={state.duration || 0}
              step={0.1}
              value={state.currentTime}
              onChange={(e) => seek(parseFloat(e.target.value))}
              className={`dj-slider ${sliderClass} w-full mt-2`}
            />
          </div>
        </div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-5 gap-2">
        <ControlBtn onClick={state.playing ? pause : play} accent={accentVar}>
          {state.playing ? <Pause size={18} /> : <Play size={18} />}
        </ControlBtn>
        <ControlBtn onClick={stop} accent={accentVar}><Square size={16} /></ControlBtn>
        <ControlBtn
          onClick={() => setCue(state.currentTime)}
          onDoubleClick={() => cue !== null && seek(cue)}
          accent={accentVar}
          active={cue !== null}
          title={cue !== null ? `Cue: ${formatTime(cue)} (double-click to jump)` : "Set cue point"}
        >
          <MapPin size={16} />
        </ControlBtn>
        <ControlBtn onClick={() => setLoop(!loop)} accent={accentVar} active={loop}>
          <Repeat size={16} />
        </ControlBtn>
        <button
          onClick={() => cue !== null && seek(cue)}
          disabled={cue === null}
          className="text-xs font-bold rounded-lg px-2 py-2 disabled:opacity-30 transition"
          style={{ border: `1px solid ${accentVar}`, color: accentVar }}
        >
          JUMP
        </button>
      </div>

      {/* Volume + Speed */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="text-[10px] uppercase tracking-widest text-muted-foreground">Volume</label>
          <input
            type="range" min={0} max={100} value={localVol}
            onChange={(e) => setLocalVol(parseInt(e.target.value))}
            className={`dj-slider ${sliderClass} w-full`}
          />
        </div>
        <div>
          <label className="text-[10px] uppercase tracking-widest text-muted-foreground">Speed {rate.toFixed(2)}x</label>
          <input
            type="range" min={0.5} max={2} step={0.05} value={rate}
            onChange={(e) => setRateLocal(parseFloat(e.target.value))}
            className={`dj-slider ${sliderClass} w-full`}
          />
        </div>
      </div>
    </div>
  );
}

function ControlBtn({
  children, onClick, onDoubleClick, accent, active, title,
}: {
  children: React.ReactNode;
  onClick: () => void;
  onDoubleClick?: () => void;
  accent: string;
  active?: boolean;
  title?: string;
}) {
  return (
    <button
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      title={title}
      className="flex items-center justify-center rounded-lg py-2 transition-all hover:scale-105"
      style={{
        border: `1px solid ${accent}`,
        background: active ? accent : "transparent",
        color: active ? "oklch(0.12 0.03 280)" : accent,
        boxShadow: active ? `0 0 12px ${accent}` : undefined,
      }}
    >
      {children}
    </button>
  );
}

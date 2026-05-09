import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";
import { Deck } from "@/components/dj/Deck";
import { Mixer } from "@/components/dj/Mixer";

export const Route = createFileRoute("/")({
  component: Index,
  head: () => ({
    meta: [
      { title: "Deckster — Your Browser DJ Console" },
      { name: "description", content: "Mix two YouTube tracks live in your browser with Deckster — a virtual DJ console with crossfader, decks, and EQ." },
    ],
  }),
});

function Index() {
  const [crossfade, setCrossfade] = useState(50);
  const [master, setMaster] = useState(85);

  // Equal-power crossfade
  const cf = crossfade / 100;
  const aGain = Math.cos(cf * Math.PI / 2);
  const bGain = Math.sin(cf * Math.PI / 2);
  const deckAVol = aGain * master;
  const deckBVol = bGain * master;

  const toggleARef = useRef<() => void>(() => {});
  const toggleBRef = useRef<() => void>(() => {});
  const lastFocused = useRef<"A" | "B">("A");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement)?.tagName === "INPUT") return;
      if (e.code === "Space") { e.preventDefault(); (lastFocused.current === "A" ? toggleARef : toggleBRef).current?.(); }
      else if (e.key.toLowerCase() === "q") { lastFocused.current = "A"; toggleARef.current?.(); }
      else if (e.key.toLowerCase() === "p") { lastFocused.current = "B"; toggleBRef.current?.(); }
      else if (e.key === "ArrowLeft") setCrossfade((v) => Math.max(0, v - 5));
      else if (e.key === "ArrowRight") setCrossfade((v) => Math.min(100, v + 5));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <main className="min-h-screen px-4 py-6 lg:px-8 lg:py-8">
      {/* Ambient glow */}
      <div
        className="pointer-events-none fixed inset-0 -z-10"
        style={{
          background: `radial-gradient(circle at 50% 0%, oklch(0.2 0 0 / 60%), transparent 60%)`,
        }}
      />

      <header className="text-center mb-6">
        <h1 className="text-5xl md:text-6xl font-black tracking-tight text-foreground">
          Deckster
        </h1>
        <p className="text-sm text-muted-foreground mt-1 tracking-[0.3em] uppercase">Your Browser DJ Console</p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px_minmax(0,1fr)] gap-4 max-w-[1600px] mx-auto">
        <Deck side="A" deckVolume={deckAVol} registerToggle={(fn) => { toggleARef.current = fn; }} />
        <Mixer crossfade={crossfade} setCrossfade={setCrossfade} master={master} setMaster={setMaster} />
        <Deck side="B" deckVolume={deckBVol} registerToggle={(fn) => { toggleBRef.current = fn; }} />
      </div>

      <footer className="max-w-[1600px] mx-auto mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
        <Hint k="Space">Toggle active deck</Hint>
        <Hint k="Q">Deck A play/pause</Hint>
        <Hint k="P">Deck B play/pause</Hint>
        <Hint k="← →">Crossfader</Hint>
        <span className="opacity-60">Embedded YouTube playback only · For personal practice</span>
      </footer>
    </main>
  );
}

function Hint({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-2">
      <kbd className="px-2 py-0.5 rounded border border-border bg-card/60 text-foreground font-mono text-[10px]">{k}</kbd>
      {children}
    </span>
  );
}

import { useEffect, useRef, useState, useCallback } from "react";

declare global {
  interface Window {
    YT: any;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<void> | null = null;
function loadYouTubeAPI(): Promise<void> {
  if (typeof window === "undefined") return Promise.resolve();
  if (window.YT && window.YT.Player) return Promise.resolve();
  if (apiPromise) return apiPromise;
  apiPromise = new Promise<void>((resolve) => {
    const tag = document.createElement("script");
    tag.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(tag);
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve();
    };
  });
  return apiPromise;
}

export interface YTPlayerState {
  ready: boolean;
  playing: boolean;
  duration: number;
  currentTime: number;
  title: string;
  thumbnail: string;
  error: string | null;
}

export function useYouTubePlayer(containerId: string) {
  const playerRef = useRef<any>(null);
  const [state, setState] = useState<YTPlayerState>({
    ready: false,
    playing: false,
    duration: 0,
    currentTime: 0,
    title: "",
    thumbnail: "",
    error: null,
  });
  const [videoId, setVideoId] = useState<string | null>(null);

  // Init player once
  useEffect(() => {
    let mounted = true;
    loadYouTubeAPI().then(() => {
      if (!mounted) return;
      const el = document.getElementById(containerId);
      if (!el) return;
      playerRef.current = new window.YT.Player(containerId, {
        height: "180",
        width: "320",
        playerVars: {
          autoplay: 0,
          controls: 0,
          disablekb: 1,
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
        },
        events: {
          onReady: () => {
            setState((s) => ({ ...s, ready: true }));
          },
          onStateChange: (e: any) => {
            const playing = e.data === window.YT.PlayerState.PLAYING;
            setState((s) => ({ ...s, playing }));
            if (e.data === window.YT.PlayerState.PLAYING) {
              try {
                const data = playerRef.current.getVideoData();
                const dur = playerRef.current.getDuration();
                setState((s) => ({
                  ...s,
                  title: data?.title || "Untitled",
                  thumbnail: data?.video_id
                    ? `https://img.youtube.com/vi/${data.video_id}/hqdefault.jpg`
                    : s.thumbnail,
                  duration: dur || 0,
                }));
              } catch {}
            }
          },
          onError: () => {
            setState((s) => ({ ...s, error: "Video unavailable or blocked from embedding." }));
          },
        },
      });
    });
    return () => {
      mounted = false;
      try { playerRef.current?.destroy?.(); } catch {}
    };
  }, [containerId]);

  // Polling time
  useEffect(() => {
    const id = setInterval(() => {
      const p = playerRef.current;
      if (!p || !state.ready) return;
      try {
        const ct = p.getCurrentTime?.() ?? 0;
        const dur = p.getDuration?.() ?? 0;
        setState((s) =>
          s.currentTime === ct && s.duration === dur ? s : { ...s, currentTime: ct, duration: dur }
        );
      } catch {}
    }, 250);
    return () => clearInterval(id);
  }, [state.ready]);

  const load = useCallback((id: string) => {
    setVideoId(id);
    setState((s) => ({ ...s, error: null, title: "Loading...", thumbnail: `https://img.youtube.com/vi/${id}/hqdefault.jpg` }));
    try {
      playerRef.current?.cueVideoById?.(id);
    } catch {}
  }, []);

  const play = useCallback(() => { try { playerRef.current?.playVideo?.(); } catch {} }, []);
  const pause = useCallback(() => { try { playerRef.current?.pauseVideo?.(); } catch {} }, []);
  const stop = useCallback(() => { try { playerRef.current?.stopVideo?.(); } catch {} }, []);
  const seek = useCallback((t: number) => { try { playerRef.current?.seekTo?.(t, true); } catch {} }, []);
  const setVolume = useCallback((v: number) => { try { playerRef.current?.setVolume?.(Math.max(0, Math.min(100, v))); } catch {} }, []);
  const setRate = useCallback((r: number) => { try { playerRef.current?.setPlaybackRate?.(r); } catch {} }, []);
  const toggle = useCallback(() => {
    if (state.playing) pause(); else play();
  }, [state.playing, play, pause]);

  return { state, videoId, load, play, pause, stop, seek, setVolume, setRate, toggle };
}

import { useEffect, useRef, useState } from "react";
import type HlsType from "hls.js";
import { Loader2, AlertTriangle, RefreshCw } from "lucide-react";

type Props = {
  src: string;
  poster?: string;
  backupSrcs?: string[];
};

export function HlsPlayer({ src, poster, backupSrcs = [] }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [activeIndex, setActiveIndex] = useState(0);

  // Build ordered source list (primary + backups, dedup, drop empties)
  const sources = Array.from(new Set([src, ...backupSrcs].filter(Boolean)));
  const currentSrc = sources[Math.min(activeIndex, sources.length - 1)];

  // Reset to primary whenever the channel (src) changes
  useEffect(() => {
    setActiveIndex(0);
  }, [src]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || !currentSrc) return;
    setLoading(true);
    setError(null);

    let hls: HlsType | null = null;
    let cancelled = false;
    let failoverTimer: ReturnType<typeof setTimeout> | null = null;
    // Hard timeout: if the stream hasn't started playing in 12s, fail over
    const loadTimer = setTimeout(() => {
      if (!cancelled && video.readyState < 3) tryFailover("timeout");
    }, 12000);

    const tryFailover = (reason: string) => {
      if (cancelled) return;
      if (activeIndex < sources.length - 1) {
        setError(`Source failed (${reason}). Switching to backup ${activeIndex + 2}/${sources.length}…`);
        failoverTimer = setTimeout(() => {
          if (!cancelled) setActiveIndex((i) => i + 1);
        }, 800);
      } else {
        setLoading(false);
        setError(`All ${sources.length} stream source${sources.length === 1 ? "" : "s"} failed. Try again later.`);
      }
    };

    const onPlaying = () => {
      setLoading(false);
      setError(null);
    };
    const onNativeError = () => tryFailover("playback error");
    video.addEventListener("playing", onPlaying);
    video.addEventListener("error", onNativeError);

    const isMp4 = currentSrc.endsWith(".mp4");
    const canNative = video.canPlayType("application/vnd.apple.mpegurl");

    if (isMp4 || canNative) {
      video.src = currentSrc;
      video.play().catch(() => {});
    } else {
      import("hls.js")
        .then(({ default: Hls }) => {
          if (cancelled || !videoRef.current) return;
          if (!Hls.isSupported()) {
            setError("HLS is not supported in this browser.");
            return;
          }
          hls = new Hls({ enableWorker: true, lowLatencyMode: true });
          hls.loadSource(currentSrc);
          hls.attachMedia(video);
          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            setLoading(false);
            video.play().catch(() => {});
          });
          let recoveryAttempts = 0;
          hls.on(Hls.Events.ERROR, (_e, data) => {
            if (!data.fatal) return;
            if (data.type === Hls.ErrorTypes.NETWORK_ERROR && recoveryAttempts === 0) {
              recoveryAttempts++;
              hls?.startLoad();
              return;
            }
            if (data.type === Hls.ErrorTypes.MEDIA_ERROR && recoveryAttempts === 0) {
              recoveryAttempts++;
              hls?.recoverMediaError();
              return;
            }
            tryFailover(data.type ?? "fatal");
          });
        })
        .catch(() => {
          if (!cancelled) tryFailover("loader");
        });
    }

    return () => {
      cancelled = true;
      if (failoverTimer) clearTimeout(failoverTimer);
      clearTimeout(loadTimer);
      video.removeEventListener("playing", onPlaying);
      video.removeEventListener("error", onNativeError);
      hls?.destroy();
    };
  }, [currentSrc, activeIndex, sources.length]);

  const retry = () => {
    setActiveIndex(0);
    setError(null);
    setLoading(true);
  };

  return (
    <div className="relative w-full aspect-video bg-black rounded-xl overflow-hidden" style={{ boxShadow: "var(--shadow-glow)" }}>
      <video
        ref={videoRef}
        poster={poster}
        controls
        playsInline
        autoPlay
        className="w-full h-full"
      />
      {sources.length > 1 && (
        <div className="absolute top-2 right-2 text-[11px] px-2 py-1 rounded bg-black/60 text-white/90">
          Source {Math.min(activeIndex + 1, sources.length)}/{sources.length}
        </div>
      )}
      {loading && !error && (
        <div className="absolute inset-0 grid place-items-center bg-black/40 pointer-events-none">
          <Loader2 className="size-10 animate-spin text-primary" />
        </div>
      )}
      {error && (
        <div className="absolute inset-x-0 bottom-0 p-3 bg-destructive/90 text-destructive-foreground text-sm flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <AlertTriangle className="size-4 shrink-0" />
            <span className="truncate">{error}</span>
          </div>
          {activeIndex >= sources.length - 1 && (
            <button
              onClick={retry}
              className="flex items-center gap-1 px-2 py-1 rounded bg-white/15 hover:bg-white/25 transition"
            >
              <RefreshCw className="size-3" /> Retry
            </button>
          )}
        </div>
      )}
    </div>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import { CheckCircle2, Keyboard, Loader2, RefreshCw } from 'lucide-react';
import { apiFetch, formatDuration } from '@/lib/api';

interface VideoPlayerProps {
  movieId?: string;
  streamUrl: string;
  posterUrl: string;
  initialProgressSeconds?: number;
  isAuthenticated: boolean;
  sourceLabel?: string;
}

export function VideoPlayer({
  movieId,
  streamUrl,
  posterUrl,
  initialProgressSeconds = 0,
  isAuthenticated,
  sourceLabel,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const lastSavedRef = useRef<number>(initialProgressSeconds);
  const [statusText, setStatusText] = useState<string>('');
  const [buffering, setBuffering] = useState<boolean>(true);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  const canSaveHistory = Boolean(isAuthenticated && movieId);

  const saveProgress = async (currentTime: number, duration: number, force = false) => {
    if (!canSaveHistory || !movieId || !Number.isFinite(duration) || duration <= 0) return;
    const rounded = Math.floor(currentTime);
    if (!force && Math.abs(rounded - lastSavedRef.current) < 8) return;

    lastSavedRef.current = rounded;
    try {
      await apiFetch(`/api/history/${movieId}`, {
        method: 'PUT',
        body: JSON.stringify({
          progressSeconds: rounded,
          durationSeconds: Math.floor(duration),
        }),
      });
      setStatusText(`Đã lưu tiến độ tại ${formatDuration(rounded)}`);
    } catch {
      // Tự động thử lại ở chu kỳ tiếp theo
    }
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    setErrorText(null);
    setBuffering(true);
    let hls: Hls | null = null;
    const isHls = streamUrl.includes('.m3u8');

    const seekToInitial = () => {
      if (
        initialProgressSeconds > 5 &&
        video.duration &&
        initialProgressSeconds < video.duration - 10
      ) {
        video.currentTime = initialProgressSeconds;
      }
    };

    if (isHls && Hls.isSupported()) {
      hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        maxBufferLength: 30,
      });
      hls.loadSource(streamUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, () => {
        seekToInitial();
        setBuffering(false);
      });
      hls.on(Hls.Events.ERROR, (_event, data) => {
        if (data.fatal) {
          if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
            hls?.startLoad();
          } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
            hls?.recoverMediaError();
          } else {
            setBuffering(false);
            setErrorText('Không thể tải luồng video HLS. Bấm "Thử lại" để kết nối lại.');
          }
        }
      });
    } else {
      video.src = streamUrl;
      video.addEventListener(
        'loadedmetadata',
        () => {
          seekToInitial();
          setBuffering(false);
        },
        { once: true },
      );
    }

    const onWaiting = () => setBuffering(true);
    const onCanPlay = () => setBuffering(false);
    const onPlaying = () => setBuffering(false);
    const onTimeUpdate = () => void saveProgress(video.currentTime, video.duration, false);
    const onPause = () => void saveProgress(video.currentTime, video.duration, true);
    const onEnded = () => void saveProgress(video.duration, video.duration, true);

    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) return;

      if (e.code === 'Space') {
        e.preventDefault();
        if (video.paused) void video.play();
        else video.pause();
      } else if (e.key === 'ArrowRight') {
        video.currentTime = Math.min(video.duration || 0, video.currentTime + 10);
      } else if (e.key === 'ArrowLeft') {
        video.currentTime = Math.max(0, video.currentTime - 10);
      } else if (e.key.toLowerCase() === 'f') {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void video.requestFullscreen?.();
      } else if (e.key.toLowerCase() === 'm') {
        video.muted = !video.muted;
      } else if (e.key.toLowerCase() === 'p') {
        if (document.pictureInPictureElement) {
          void document.exitPictureInPicture?.();
        } else {
          void video.requestPictureInPicture?.();
        }
      }
    };

    video.addEventListener('waiting', onWaiting);
    video.addEventListener('canplay', onCanPlay);
    video.addEventListener('playing', onPlaying);
    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('pause', onPause);
    video.addEventListener('ended', onEnded);
    window.addEventListener('keydown', onKeyDown);

    return () => {
      if (video.currentTime > 0 && video.duration > 0) {
        void saveProgress(video.currentTime, video.duration, true);
      }
      video.removeEventListener('waiting', onWaiting);
      video.removeEventListener('canplay', onCanPlay);
      video.removeEventListener('playing', onPlaying);
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('ended', onEnded);
      window.removeEventListener('keydown', onKeyDown);
      if (hls) hls.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movieId, streamUrl, isAuthenticated, reloadNonce]);

  return (
    <div className="space-y-3">
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-sky-200/20 bg-black shadow-[0_0_55px_rgba(56,189,248,0.14)]">
        <video
          ref={videoRef}
          poster={posterUrl || '/images/fallback-backdrop.svg'}
          controls
          playsInline
          preload="auto"
          className="h-full w-full"
        />

        {buffering && !errorText && (
          <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#030816]/60 backdrop-blur-xs">
            <Loader2 className="h-9 w-9 animate-spin text-sky-300" />
            <span className="text-xs font-medium text-sky-100">Đang tải luồng phim...</span>
          </div>
        )}
      </div>

      {errorText && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-400/35 bg-rose-950/40 px-4 py-3 text-sm text-rose-200">
          <span>{errorText}</span>
          <button
            type="button"
            onClick={() => setReloadNonce((n) => n + 1)}
            className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/20 bg-sky-950/60 px-3.5 py-1 text-xs font-semibold text-sky-200 hover:bg-sky-900"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Thử lại
          </button>
        </div>
      )}

      <div className="glass-panel flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2.5 text-xs text-slate-300">
        {canSaveHistory ? (
          <div className="flex items-center gap-1.5">
            {statusText ? (
              <>
                <CheckCircle2 className="h-4 w-4 text-sky-300" />
                <span className="text-sky-200">{statusText}</span>
              </>
            ) : (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-300/70" />
                <span>Tiến độ xem sẽ tự động lưu vào PostgreSQL khi bạn xem phim.</span>
              </>
            )}
          </div>
        ) : !movieId ? (
          <span>Đang phát trực tiếp phim miễn phí từ kho mở Internet Archive.</span>
        ) : (
          <span>Đăng nhập để tự động lưu lịch sử và xem tiếp đúng vị trí đang dở.</span>
        )}

        <div className="flex items-center gap-3 text-[11px] text-slate-400">
          <span className="hidden items-center gap-1 sm:inline-flex">
            <Keyboard className="h-3.5 w-3.5 text-sky-300/80" />
            Space: Phát/Dừng • ←/→: ±10s • M: Tắt tiếng • F: Toàn màn hình
          </span>
          <span className="rounded-full border border-sky-200/15 bg-sky-300/10 px-2 py-0.5 font-mono text-sky-200">
            {sourceLabel || (streamUrl.includes('.m3u8') ? 'HLS' : 'MP4')}
          </span>
        </div>
      </div>
    </div>
  );
}

'use client';

import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  CheckCircle2,
  Gauge,
  Keyboard,
  Loader2,
  Maximize2,
  Minimize2,
  RefreshCw,
  Settings2,
  Subtitles,
} from 'lucide-react';
import { apiFetch, formatDuration } from '@/lib/api';

interface VideoPlayerProps {
  movieId?: string;
  localStorageKey?: string;
  streamUrl: string;
  posterUrl: string;
  initialProgressSeconds?: number;
  isAuthenticated: boolean;
  sourceLabel?: string;
  onEnded?: () => void;
}

interface QualityLevel {
  index: number;
  label: string;
}

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

function srtToVtt(srtText: string): string {
  const normalized = srtText.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  if (normalized.trim().startsWith('WEBVTT')) return normalized;
  return (
    'WEBVTT\n\n' +
    normalized.replace(/(\d{2}:\d{2}:\d{2}),(\d{3})/g, '$1.$2')
  );
}

export function VideoPlayer({
  movieId,
  localStorageKey,
  streamUrl,
  posterUrl,
  initialProgressSeconds = 0,
  isAuthenticated,
  sourceLabel,
  onEnded,
}: VideoPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const subtitleInputRef = useRef<HTMLInputElement | null>(null);
  const lastSavedRef = useRef<number>(initialProgressSeconds);

  const [statusText, setStatusText] = useState<string>('');
  const [buffering, setBuffering] = useState<boolean>(true);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  // Advanced Netflix-style controls
  const [levels, setLevels] = useState<QualityLevel[]>([]);
  const [currentLevel, setCurrentLevel] = useState<number>(-1);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [theaterMode, setTheaterMode] = useState<boolean>(false);
  const [subtitleUrl, setSubtitleUrl] = useState<string | null>(null);
  const [subtitleName, setSubtitleName] = useState<string | null>(null);

  const canSaveDbHistory = Boolean(isAuthenticated && movieId);

  const getInitialTime = (): number => {
    if (initialProgressSeconds > 5) return initialProgressSeconds;
    if (localStorageKey && typeof window !== 'undefined') {
      try {
        const raw = window.localStorage.getItem(localStorageKey);
        if (raw) {
          const parsed = JSON.parse(raw) as { progressSeconds?: number };
          if (typeof parsed.progressSeconds === 'number' && parsed.progressSeconds > 5) {
            return parsed.progressSeconds;
          }
        }
      } catch {
        // Ignore storage errors
      }
    }
    return 0;
  };

  const saveProgress = async (currentTime: number, duration: number, force = false) => {
    if (!Number.isFinite(duration) || duration <= 0) return;
    const rounded = Math.floor(currentTime);
    if (!force && Math.abs(rounded - lastSavedRef.current) < 8) return;
    lastSavedRef.current = rounded;

    if (canSaveDbHistory && movieId) {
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
    } else if (localStorageKey && typeof window !== 'undefined') {
      try {
        window.localStorage.setItem(
          localStorageKey,
          JSON.stringify({
            progressSeconds: rounded,
            durationSeconds: Math.floor(duration),
            updatedAt: Date.now(),
          }),
        );
        setStatusText(`Đã lưu cục bộ tại ${formatDuration(rounded)}`);
      } catch {
        // Ignore storage quota errors
      }
    }
  };

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    setErrorText(null);
    setBuffering(true);
    setLevels([]);
    setCurrentLevel(-1);

    let hls: Hls | null = null;
    const isHls = streamUrl.includes('.m3u8');
    const resumeAt = getInitialTime();

    const seekToInitial = () => {
      if (resumeAt > 5 && video.duration && resumeAt < video.duration - 10) {
        video.currentTime = resumeAt;
        setStatusText(`Đã tiếp tục từ ${formatDuration(resumeAt)}`);
      }
    };

    if (isHls && Hls.isSupported()) {
      hls = new Hls({
        enableWorker: true,
        lowLatencyMode: false,
        startLevel: -1,
        capLevelToPlayerSize: true,
        maxBufferLength: 18,
        maxMaxBufferLength: 40,
        maxBufferSize: 30 * 1000 * 1000,
        backBufferLength: 15,
      });
      hlsRef.current = hls;
      hls.loadSource(streamUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, (_evt, data) => {
        const parsedLevels: QualityLevel[] = data.levels
          .map((lvl, idx) => ({
            index: idx,
            label: lvl.height ? `${lvl.height}p` : `${Math.round((lvl.bitrate || 0) / 1000)}k`,
          }))
          .sort((a, b) => parseInt(b.label, 10) - parseInt(a.label, 10));
        setLevels(parsedLevels);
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
      hlsRef.current = null;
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
    const onLoadedData = () => setBuffering(false);
    const onVideoError = () => {
      setBuffering(false);
      setErrorText(
        'Không thể tải luồng video này (máy chủ nguồn đang chậm hoặc file không tương thích). Bấm "Thử lại" để kết nối lại.',
      );
    };
    const onTimeUpdate = () => void saveProgress(video.currentTime, video.duration, false);
    const onPause = () => void saveProgress(video.currentTime, video.duration, true);
    const onEndedHandler = () => {
      void saveProgress(video.duration, video.duration, true);
      onEnded?.();
    };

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
      } else if (e.key.toLowerCase() === 't') {
        setTheaterMode((v) => !v);
      }
    };

    video.addEventListener('waiting', onWaiting);
    video.addEventListener('canplay', onCanPlay);
    video.addEventListener('playing', onPlaying);
    video.addEventListener('loadeddata', onLoadedData);
    video.addEventListener('error', onVideoError);
    video.addEventListener('timeupdate', onTimeUpdate);
    video.addEventListener('pause', onPause);
    video.addEventListener('ended', onEndedHandler);
    window.addEventListener('keydown', onKeyDown);

    return () => {
      if (video.currentTime > 0 && video.duration > 0) {
        void saveProgress(video.currentTime, video.duration, true);
      }
      video.removeEventListener('waiting', onWaiting);
      video.removeEventListener('canplay', onCanPlay);
      video.removeEventListener('playing', onPlaying);
      video.removeEventListener('loadeddata', onLoadedData);
      video.removeEventListener('error', onVideoError);
      video.removeEventListener('timeupdate', onTimeUpdate);
      video.removeEventListener('pause', onPause);
      video.removeEventListener('ended', onEndedHandler);
      window.removeEventListener('keydown', onKeyDown);
      if (hls) hls.destroy();
      hlsRef.current = null;
      // Release video decoder & media buffer RAM immediately on unmount
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movieId, localStorageKey, streamUrl, isAuthenticated, reloadNonce]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  useEffect(() => {
    return () => {
      if (subtitleUrl) URL.revokeObjectURL(subtitleUrl);
    };
  }, [subtitleUrl]);

  const handleQualityChange = (levelIdx: number) => {
    setCurrentLevel(levelIdx);
    if (hlsRef.current) {
      hlsRef.current.currentLevel = levelIdx;
    }
  };

  const handleSubtitleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const vtt = srtToVtt(text);
    const blob = new Blob([vtt], { type: 'text/vtt' });
    if (subtitleUrl) URL.revokeObjectURL(subtitleUrl);
    setSubtitleUrl(URL.createObjectURL(blob));
    setSubtitleName(file.name);
  };

  return (
    <>
      {theaterMode && (
        <div
          onClick={() => setTheaterMode(false)}
          className="fixed inset-0 z-30 bg-[#01030a]/92 backdrop-blur-xs transition-opacity"
          aria-hidden="true"
        />
      )}

      <div className={`space-y-3 ${theaterMode ? 'relative z-40' : ''}`}>
        <div
          className={`relative aspect-video w-full overflow-hidden rounded-2xl border border-sky-200/20 bg-black shadow-[0_0_55px_rgba(56,189,248,0.16)] ${
            theaterMode ? 'ring-1 ring-sky-300/35 shadow-[0_0_90px_rgba(56,189,248,0.22)]' : ''
          }`}
        >
          <video
            ref={videoRef}
            poster={posterUrl || '/images/fallback-backdrop.svg'}
            controls
            playsInline
            preload="auto"
            className="h-full w-full"
          >
            {subtitleUrl && (
              <track
                kind="subtitles"
                src={subtitleUrl}
                srcLang="vi"
                label={subtitleName || 'Phụ đề'}
                default
              />
            )}
          </video>

          {buffering && !errorText && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#030816]/60 backdrop-blur-xs">
              <Loader2 className="h-9 w-9 animate-spin text-sky-300" />
              <span className="text-xs font-medium text-sky-100">Đang tải luồng phim...</span>
            </div>
          )}
        </div>

        {/* Advanced Player Toolbar */}
        <div className="glass-panel flex flex-wrap items-center justify-between gap-2.5 rounded-xl px-4 py-2.5 text-xs text-slate-300">
          <div className="flex flex-wrap items-center gap-2">
            {/* Quality Selector (HLS) */}
            {levels.length > 1 && (
              <label className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/15 bg-[#040a1a]/80 px-2.5 py-1 text-sky-100">
                <Settings2 className="h-3.5 w-3.5 text-sky-300" />
                <select
                  aria-label="Chọn độ phân giải video"
                  value={currentLevel}
                  onChange={(e) => handleQualityChange(Number(e.target.value))}
                  className="bg-transparent text-xs outline-none"
                >
                  <option value={-1} className="bg-[#040a1a]">
                    Tự động (Auto)
                  </option>
                  {levels.map((lvl) => (
                    <option key={lvl.index} value={lvl.index} className="bg-[#040a1a]">
                      {lvl.label}
                    </option>
                  ))}
                </select>
              </label>
            )}

            {/* Playback Speed */}
            <label className="inline-flex items-center gap-1.5 rounded-full border border-sky-200/15 bg-[#040a1a]/80 px-2.5 py-1 text-sky-100">
              <Gauge className="h-3.5 w-3.5 text-sky-300" />
              <select
                aria-label="Tốc độ phát"
                value={playbackRate}
                onChange={(e) => setPlaybackRate(Number(e.target.value))}
                className="bg-transparent text-xs outline-none"
              >
                {SPEED_OPTIONS.map((sp) => (
                  <option key={sp} value={sp} className="bg-[#040a1a]">
                    {sp === 1 ? '1x (Chuẩn)' : `${sp}x`}
                  </option>
                ))}
              </select>
            </label>

            {/* Subtitle Upload (.vtt / .srt) */}
            <input
              ref={subtitleInputRef}
              type="file"
              accept=".vtt,.srt"
              onChange={handleSubtitleUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => subtitleInputRef.current?.click()}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 transition ${
                subtitleName
                  ? 'border-sky-300/45 bg-sky-300/15 text-sky-200'
                  : 'border-sky-200/15 bg-[#040a1a]/80 text-slate-300 hover:border-sky-300/40 hover:text-sky-100'
              }`}
            >
              <Subtitles className="h-3.5 w-3.5" />
              <span className="max-w-[120px] truncate">
                {subtitleName ? subtitleName : 'Phụ đề (.vtt/.srt)'}
              </span>
            </button>

            {/* Theater Mode */}
            <button
              type="button"
              onClick={() => setTheaterMode((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 transition ${
                theaterMode
                  ? 'border-sky-300/50 bg-sky-300/20 text-sky-100'
                  : 'border-sky-200/15 bg-[#040a1a]/80 text-slate-300 hover:border-sky-300/40 hover:text-sky-100'
              }`}
            >
              {theaterMode ? (
                <>
                  <Minimize2 className="h-3.5 w-3.5" />
                  Bật đèn
                </>
              ) : (
                <>
                  <Maximize2 className="h-3.5 w-3.5" />
                  Tắt đèn (Rạp chiếu)
                </>
              )}
            </button>
          </div>

          <span className="rounded-full border border-sky-200/15 bg-sky-300/10 px-2.5 py-0.5 font-mono text-[11px] text-sky-200">
            {sourceLabel || (streamUrl.includes('.m3u8') ? 'HLS' : 'MP4')}
          </span>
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

        <div className="glass-panel flex flex-wrap items-center justify-between gap-2 rounded-xl px-4 py-2 text-xs text-slate-300">
          {canSaveDbHistory || localStorageKey ? (
            <div className="flex items-center gap-1.5">
              {statusText ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-sky-300" />
                  <span className="text-sky-200">{statusText}</span>
                </>
              ) : (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-sky-300/70" />
                  <span>
                    {canSaveDbHistory
                      ? 'Tiến độ xem tự động lưu vào tài khoản PostgreSQL.'
                      : 'Tiến độ xem tự động lưu trên trình duyệt của bạn.'}
                  </span>
                </>
              )}
            </div>
          ) : (
            <span>Đăng nhập để tự động lưu lịch sử và xem tiếp đúng vị trí đang dở.</span>
          )}

          <span className="hidden items-center gap-1 text-[11px] text-slate-400 sm:inline-flex">
            <Keyboard className="h-3.5 w-3.5 text-sky-300/80" />
            Space • ←/→ ±10s • M Tắt tiếng • T Rạp chiếu • F Toàn màn hình
          </span>
        </div>
      </div>
    </>
  );
}

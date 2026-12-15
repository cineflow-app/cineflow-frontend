'use client';

import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  BookmarkPlus,
  CheckCircle2,
  Expand,
  FastForward,
  Gauge,
  Keyboard,
  Loader2,
  Maximize2,
  Minimize2,
  Moon,
  PictureInPicture2,
  RefreshCw,
  Rewind,
  Settings2,
  SkipForward,
  Sparkles,
  Subtitles,
  X,
} from 'lucide-react';
import { apiFetch, formatDuration } from '@/lib/api';
import { extractYoutubeId, getYoutubeEmbedUrl } from '@/lib/youtube';
import type { ArchiveQualitySource } from '@/types';

interface VideoPlayerProps {
  movieId?: string;
  episodeId?: string;
  localStorageKey?: string;
  streamUrl: string;
  qualitySources?: ArchiveQualitySource[];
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

type PicturePreset = 'standard' | 'vivid' | 'night';

const SPEED_OPTIONS = [0.5, 0.75, 1, 1.25, 1.5, 2];

const PICTURE_FILTER_MAP: Record<PicturePreset, string> = {
  standard: 'none',
  vivid: 'contrast(1.07) saturate(1.12) brightness(1.03)',
  night: 'sepia(0.16) brightness(0.92) contrast(1.04)',
};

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
  episodeId,
  localStorageKey,
  streamUrl,
  qualitySources = [],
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
  const switchSeekRef = useRef<number>(0);

  const [activeStreamUrl, setActiveStreamUrl] = useState<string>(streamUrl);
  const [statusText, setStatusText] = useState<string>('');
  const [osdText, setOsdText] = useState<string | null>(null);
  const [buffering, setBuffering] = useState<boolean>(true);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  // Pro Cinema Controls
  const [levels, setLevels] = useState<QualityLevel[]>([]);
  const [currentLevel, setCurrentLevel] = useState<number>(-1);
  const [playbackRate, setPlaybackRate] = useState<number>(1);
  const [theaterMode, setTheaterMode] = useState<boolean>(false);
  const [fillFrame, setFillFrame] = useState<boolean>(false);
  const [picturePreset, setPicturePreset] = useState<PicturePreset>('standard');
  const [sleepMinutes, setSleepMinutes] = useState<number>(0);
  const [showSkipIntro, setShowSkipIntro] = useState<boolean>(false);
  const [subtitleUrl, setSubtitleUrl] = useState<string | null>(null);
  const [subtitleName, setSubtitleName] = useState<string | null>(null);
  const [bookmarks, setBookmarks] = useState<number[]>([]);
  const [showProTools, setShowProTools] = useState<boolean>(false);

  const activeProCount =
    (picturePreset !== 'standard' ? 1 : 0) +
    (sleepMinutes > 0 ? 1 : 0) +
    (fillFrame ? 1 : 0) +
    (subtitleName ? 1 : 0);

  const canSaveDbHistory = Boolean(isAuthenticated && movieId);
  const bookmarkStorageKey = `cineflow:bookmarks:${movieId || localStorageKey || streamUrl}`;
  const youtubeVideoId = extractYoutubeId(activeStreamUrl);

  const flashOsd = (msg: string) => {
    setOsdText(msg);
    setTimeout(() => {
      setOsdText((prev) => (prev === msg ? null : prev));
    }, 1500);
  };

  useEffect(() => {
    setActiveStreamUrl(streamUrl);
  }, [streamUrl]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    try {
      const raw = window.localStorage.getItem(bookmarkStorageKey);
      if (raw) {
        const parsed = JSON.parse(raw) as number[];
        if (Array.isArray(parsed)) setBookmarks(parsed);
      } else {
        setBookmarks([]);
      }
    } catch {
      setBookmarks([]);
    }
  }, [bookmarkStorageKey]);

  const getInitialTime = (): number => {
    if (switchSeekRef.current > 2) {
      const target = switchSeekRef.current;
      switchSeekRef.current = 0;
      return target;
    }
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
        const endpoint = episodeId
          ? `/api/history/episodes/${episodeId}`
          : `/api/history/${movieId}`;
        await apiFetch(endpoint, {
          method: 'PUT',
          body: JSON.stringify({
            progressSeconds: rounded,
            durationSeconds: Math.floor(duration),
          }),
        });
        setStatusText(`Đã lưu tiến độ tại ${formatDuration(rounded)}`);
      } catch {
        // Retry on next cycle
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
        // Ignore storage errors
      }
    }
  };

  useEffect(() => {
    if (youtubeVideoId) {
      setErrorText(null);
      setBuffering(false);
      setLevels([]);
      setCurrentLevel(-1);
      return;
    }

    const video = videoRef.current;
    if (!video) return;

    setErrorText(null);
    setBuffering(true);
    setLevels([]);
    setCurrentLevel(-1);

    let hls: Hls | null = null;
    const isHls = activeStreamUrl.includes('.m3u8');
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
        // Unlock Full HD 1080p even on compact/HiDPI viewports
        capLevelToPlayerSize: false,
        maxBufferLength: 18,
        maxMaxBufferLength: 40,
        maxBufferSize: 30 * 1000 * 1000,
        backBufferLength: 15,
      });
      hlsRef.current = hls;
      hls.loadSource(activeStreamUrl);
      hls.attachMedia(video);
      hls.on(Hls.Events.MANIFEST_PARSED, (_evt, data) => {
        const parsedLevels: QualityLevel[] = data.levels
          .map((lvl, idx) => ({
            index: idx,
            label: lvl.height
              ? lvl.height >= 1080
                ? `${lvl.height}p Full HD`
                : `${lvl.height}p`
              : `${Math.round((lvl.bitrate || 0) / 1000)}k`,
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
      video.src = activeStreamUrl;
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
    const onTimeUpdate = () => {
      setShowSkipIntro(video.currentTime >= 4 && video.currentTime <= 120 && video.duration > 240);
      void saveProgress(video.currentTime, video.duration, false);
    };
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
        flashOsd('+10 giây');
      } else if (e.key === 'ArrowLeft') {
        video.currentTime = Math.max(0, video.currentTime - 10);
        flashOsd('-10 giây');
      } else if (e.key.toLowerCase() === 'f') {
        if (document.fullscreenElement) void document.exitFullscreen();
        else void video.requestFullscreen?.();
      } else if (e.key.toLowerCase() === 'm') {
        video.muted = !video.muted;
        flashOsd(video.muted ? 'Đã tắt tiếng' : 'Đã bật tiếng');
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
      video.pause();
      video.removeAttribute('src');
      video.load();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [movieId, localStorageKey, activeStreamUrl, isAuthenticated, reloadNonce, youtubeVideoId]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  // Sleep Timer
  useEffect(() => {
    if (sleepMinutes <= 0) return;
    const timer = setTimeout(() => {
      if (videoRef.current && !videoRef.current.paused) {
        videoRef.current.pause();
      }
      setSleepMinutes(0);
      flashOsd('Hết giờ hẹn ngủ — Đã tạm dừng phim');
    }, sleepMinutes * 60_000);
    return () => clearTimeout(timer);
  }, [sleepMinutes]);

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
    const label = levelIdx === -1 ? 'Tự động (Ưu tiên HD)' : levels.find((l) => l.index === levelIdx)?.label;
    if (label) flashOsd(`Chất lượng: ${label}`);
  };

  const handleArchiveSourceChange = (url: string) => {
    if (videoRef.current && videoRef.current.currentTime > 2) {
      switchSeekRef.current = videoRef.current.currentTime;
    }
    setActiveStreamUrl(url);
    flashOsd('Đang chuyển độ phân giải...');
  };

  const seekBy = (delta: number) => {
    const v = videoRef.current;
    if (!v) return;
    v.currentTime = Math.max(0, Math.min(v.duration || 0, v.currentTime + delta));
    flashOsd(delta > 0 ? `+${delta}s` : `${delta}s`);
  };

  const handleSkipIntro = () => {
    seekBy(85);
    setShowSkipIntro(false);
  };

  const handleAddBookmark = () => {
    const v = videoRef.current;
    if (!v || !Number.isFinite(v.currentTime)) return;
    const sec = Math.floor(v.currentTime);
    setBookmarks((prev) => {
      if (prev.some((b) => Math.abs(b - sec) < 3)) return prev;
      const next = [...prev, sec].sort((a, b) => a - b).slice(0, 12);
      try {
        window.localStorage.setItem(bookmarkStorageKey, JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
    flashOsd(`Đã đánh dấu ${formatDuration(sec)}`);
  };

  const handleRemoveBookmark = (sec: number) => {
    setBookmarks((prev) => {
      const next = prev.filter((b) => b !== sec);
      try {
        window.localStorage.setItem(bookmarkStorageKey, JSON.stringify(next));
      } catch {
        // Ignore
      }
      return next;
    });
  };

  const handlePiP = async () => {
    const v = videoRef.current;
    if (!v) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
      } else {
        await v.requestPictureInPicture();
      }
    } catch {
      flashOsd('Trình duyệt chưa hỗ trợ PiP');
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
    flashOsd(`Đã nạp phụ đề: ${file.name}`);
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
          {youtubeVideoId ? (
            <iframe
              key={youtubeVideoId}
              src={getYoutubeEmbedUrl(youtubeVideoId)}
              title="CineFlow YouTube Full HD Player"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              style={{ filter: PICTURE_FILTER_MAP[picturePreset] }}
              className="h-full w-full border-0 transition-all duration-300"
            />
          ) : (
            <video
              ref={videoRef}
              poster={posterUrl || '/images/fallback-backdrop.svg'}
              controls
              playsInline
              preload="auto"
              style={{ filter: PICTURE_FILTER_MAP[picturePreset] }}
              className={`h-full w-full transition-all duration-300 ${
                fillFrame ? 'object-cover' : 'object-contain'
              }`}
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
          )}

          {/* OSD Toast on Video */}
          {osdText && (
            <div className="pointer-events-none absolute top-4 left-1/2 z-20 -translate-x-1/2 rounded-full border border-sky-300/35 bg-[#040a1a]/85 px-4 py-1.5 text-xs font-semibold text-sky-100 backdrop-blur-md">
              {osdText}
            </div>
          )}

          {/* Netflix-style Skip Intro Button */}
          {showSkipIntro && !buffering && (
            <button
              type="button"
              onClick={handleSkipIntro}
              className="starlight-btn absolute right-3 bottom-14 z-20 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold shadow-xl sm:right-5 sm:bottom-16 sm:px-4"
            >
              <SkipForward className="h-3.5 w-3.5" />
              Bỏ qua mở đầu
            </button>
          )}

          {buffering && !errorText && (
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-[#030816]/60 backdrop-blur-xs">
              <Loader2 className="h-9 w-9 animate-spin text-sky-300" />
              <span className="text-xs font-medium text-sky-100">Đang tải luồng phim...</span>
            </div>
          )}
        </div>

        {/* Pro Cinema Control Toolbar */}
        <div className="glass-panel space-y-2.5 rounded-xl px-3 py-2.5 text-xs text-slate-300 sm:px-3.5">
          {/* Primary Row: Always visible & uncluttered on mobile */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              {/* Quick -10s / +10s */}
              <div className="inline-flex min-h-[34px] items-center overflow-hidden rounded-full border border-sky-200/15 bg-[#040a1a]/80 tabular-nums">
                <button
                  type="button"
                  onClick={() => seekBy(-10)}
                  title="Tua lùi 10 giây"
                  className="inline-flex h-full items-center gap-1 px-2.5 py-1.5 text-sky-100 transition hover:bg-sky-300/15"
                >
                  <Rewind className="h-3.5 w-3.5 text-sky-300" />
                  -10s
                </button>
                <span className="h-3.5 w-px bg-sky-200/15" />
                <button
                  type="button"
                  onClick={() => seekBy(10)}
                  title="Tua tới 10 giây"
                  className="inline-flex h-full items-center gap-1 px-2.5 py-1.5 text-sky-100 transition hover:bg-sky-300/15"
                >
                  +10s
                  <FastForward className="h-3.5 w-3.5 text-sky-300" />
                </button>
              </div>

              {/* HLS Quality Selector (Full HD 1080p Unlocked) */}
              {levels.length > 1 && (
                <label className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-sky-200/15 bg-[#040a1a]/80 px-2.5 py-1 text-sky-100">
                  <Settings2 className="h-3.5 w-3.5 text-sky-300" />
                  <select
                    aria-label="Chọn độ phân giải HLS"
                    value={currentLevel}
                    onChange={(e) => handleQualityChange(Number(e.target.value))}
                    className="bg-transparent text-xs outline-none"
                  >
                    <option value={-1} className="bg-[#040a1a]">
                      Auto (Full HD)
                    </option>
                    {levels.map((lvl) => (
                      <option key={lvl.index} value={lvl.index} className="bg-[#040a1a]">
                        {lvl.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {/* Archive Multi-Quality Selector */}
              {levels.length <= 1 && qualitySources.length > 1 && (
                <label className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-sky-200/15 bg-[#040a1a]/80 px-2.5 py-1 text-sky-100">
                  <Settings2 className="h-3.5 w-3.5 text-sky-300" />
                  <select
                    aria-label="Chọn phiên bản chất lượng"
                    value={activeStreamUrl}
                    onChange={(e) => handleArchiveSourceChange(e.target.value)}
                    className="bg-transparent text-xs outline-none"
                  >
                    {qualitySources.map((src) => (
                      <option key={src.url} value={src.url} className="bg-[#040a1a]">
                        {src.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              {/* Playback Speed */}
              <label className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-sky-200/15 bg-[#040a1a]/80 px-2.5 py-1 text-sky-100 tabular-nums">
                <Gauge className="h-3.5 w-3.5 text-sky-300" />
                <select
                  aria-label="Tốc độ phát"
                  value={playbackRate}
                  onChange={(e) => setPlaybackRate(Number(e.target.value))}
                  className="bg-transparent text-xs outline-none"
                >
                  {SPEED_OPTIONS.map((sp) => (
                    <option key={sp} value={sp} className="bg-[#040a1a]">
                      {sp === 1 ? '1x' : `${sp}x`}
                    </option>
                  ))}
                </select>
              </label>

              {/* Theater Mode */}
              <button
                type="button"
                onClick={() => setTheaterMode((v) => !v)}
                className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-2.5 py-1 transition ${
                  theaterMode
                    ? 'border-sky-300/50 bg-sky-300/20 text-sky-100'
                    : 'border-sky-200/15 bg-[#040a1a]/80 text-slate-300 hover:border-sky-300/40'
                }`}
              >
                {theaterMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
                {theaterMode ? 'Bật đèn' : 'Tắt đèn'}
              </button>

              {/* Mobile-only toggle for Secondary Pro Controls */}
              <button
                type="button"
                onClick={() => setShowProTools((v) => !v)}
                aria-expanded={showProTools}
                className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-2.5 py-1 transition md:hidden ${
                  showProTools || activeProCount > 0
                    ? 'border-sky-300/45 bg-sky-300/15 text-sky-200'
                    : 'border-sky-200/15 bg-[#040a1a]/80 text-slate-300'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5 text-sky-300" />
                Tiện ích
                {activeProCount > 0 && (
                  <span className="ml-0.5 rounded-full bg-sky-300/25 px-1.5 text-[10px] font-bold text-sky-100 tabular-nums">
                    {activeProCount}
                  </span>
                )}
              </button>
            </div>

            <span className="rounded-full border border-sky-200/15 bg-sky-300/10 px-2.5 py-1 font-mono text-[11px] text-sky-200">
              {sourceLabel ||
                (youtubeVideoId
                  ? 'YOUTUBE FULL HD'
                  : activeStreamUrl.includes('.m3u8')
                    ? 'HLS HD'
                    : 'MP4')}
            </span>
          </div>

          {/* Secondary Pro Controls: Always visible on md+, collapsible on mobile */}
          <div
            className={`${
              showProTools ? 'flex' : 'hidden md:flex'
            } flex-wrap items-center gap-1.5 border-t border-sky-200/10 pt-2.5 sm:gap-2`}
          >
            {/* Picture Enhancer Preset */}
            <label className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-sky-200/15 bg-[#040a1a]/80 px-2.5 py-1 text-sky-100">
              <Sparkles className="h-3.5 w-3.5 text-sky-300" />
              <select
                aria-label="Chế độ màu hình ảnh"
                value={picturePreset}
                onChange={(e) => setPicturePreset(e.target.value as PicturePreset)}
                className="bg-transparent text-xs outline-none"
              >
                <option value="standard" className="bg-[#040a1a]">
                  Màu chuẩn
                </option>
                <option value="vivid" className="bg-[#040a1a]">
                  Sắc nét HD Vivid
                </option>
                <option value="night" className="bg-[#040a1a]">
                  Dịu mắt ban đêm
                </option>
              </select>
            </label>

            {/* Sleep Timer */}
            <label className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full border border-sky-200/15 bg-[#040a1a]/80 px-2.5 py-1 text-sky-100">
              <Moon className="h-3.5 w-3.5 text-sky-300" />
              <select
                aria-label="Hẹn giờ tắt"
                value={sleepMinutes}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setSleepMinutes(val);
                  flashOsd(val > 0 ? `Hẹn tắt sau ${val} phút` : 'Đã hủy hẹn giờ tắt');
                }}
                className="bg-transparent text-xs outline-none"
              >
                <option value={0} className="bg-[#040a1a]">
                  Hẹn tắt: Tắt
                </option>
                <option value={15} className="bg-[#040a1a]">
                  15 phút
                </option>
                <option value={30} className="bg-[#040a1a]">
                  30 phút
                </option>
                <option value={60} className="bg-[#040a1a]">
                  60 phút
                </option>
              </select>
            </label>

            {/* Aspect Fill / Fit */}
            <button
              type="button"
              onClick={() => {
                setFillFrame((v) => !v);
                flashOsd(!fillFrame ? 'Tỉ lệ: Lấp đầy khung' : 'Tỉ lệ: Vừa khung gốc');
              }}
              className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-2.5 py-1 transition ${
                fillFrame
                  ? 'border-sky-300/45 bg-sky-300/15 text-sky-200'
                  : 'border-sky-200/15 bg-[#040a1a]/80 text-slate-300 hover:border-sky-300/40'
              }`}
              title="Đổi tỉ lệ khung hình (Vừa khung / Lấp đầy)"
            >
              <Expand className="h-3.5 w-3.5" />
              {fillFrame ? 'Lấp đầy' : 'Vừa khung'}
            </button>

            {/* Subtitle Upload */}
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
              className={`inline-flex min-h-[34px] items-center gap-1 rounded-full border px-2.5 py-1 transition ${
                subtitleName
                  ? 'border-sky-300/45 bg-sky-300/15 text-sky-200'
                  : 'border-sky-200/15 bg-[#040a1a]/80 text-slate-300 hover:border-sky-300/40'
              }`}
            >
              <Subtitles className="h-3.5 w-3.5" />
              <span className="max-w-[90px] truncate">{subtitleName || 'Phụ đề'}</span>
            </button>

            {/* Bookmark Timestamp */}
            <button
              type="button"
              onClick={handleAddBookmark}
              title="Đánh dấu khoảnh khắc hiện tại"
              className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-sky-200/15 bg-[#040a1a]/80 px-2.5 py-1 text-slate-300 transition hover:border-sky-300/40 hover:text-sky-100"
            >
              <BookmarkPlus className="h-3.5 w-3.5 text-sky-300" />
              Đánh dấu
            </button>

            {/* Picture-in-Picture */}
            <button
              type="button"
              onClick={handlePiP}
              title="Thu nhỏ góc màn hình (PiP)"
              className="inline-flex min-h-[34px] items-center gap-1 rounded-full border border-sky-200/15 bg-[#040a1a]/80 px-2.5 py-1 text-slate-300 transition hover:border-sky-300/40 hover:text-sky-100"
            >
              <PictureInPicture2 className="h-3.5 w-3.5" />
              PiP
            </button>
          </div>
        </div>

        {/* Saved Scene Bookmarks */}
        {bookmarks.length > 0 && (
          <div className="glass-panel flex flex-wrap items-center gap-2 rounded-xl px-4 py-2 text-xs">
            <span className="font-semibold text-sky-200">Khoảnh khắc đã đánh dấu:</span>
            {bookmarks.map((sec) => (
              <span
                key={sec}
                className="inline-flex items-center gap-1 rounded-full border border-sky-300/25 bg-sky-300/10 px-2.5 py-0.5 text-sky-100"
              >
                <button
                  type="button"
                  onClick={() => {
                    if (videoRef.current) videoRef.current.currentTime = sec;
                    flashOsd(`Nhảy tới ${formatDuration(sec)}`);
                  }}
                  className="hover:underline"
                >
                  {formatDuration(sec)}
                </button>
                <button
                  type="button"
                  onClick={() => handleRemoveBookmark(sec)}
                  aria-label={`Xóa mốc ${formatDuration(sec)}`}
                  className="text-slate-400 hover:text-rose-300"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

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
            Space • ←/→ ±10s • M Tắt tiếng • P PiP • T Tắt đèn • F Toàn màn hình
          </span>
        </div>
      </div>
    </>
  );
}

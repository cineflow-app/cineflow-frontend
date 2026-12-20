'use client';

import { useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import {
  Pause,
  Play,
  Radio,
  RefreshCw,
  RotateCcw,
  RotateCw,
  Volume2,
} from 'lucide-react';
import { formatDuration } from '@/lib/api';
import { extractYoutubeId, getYoutubeEmbedUrl } from '@/lib/youtube';

interface PartyPlayerProps {
  streamUrl: string;
  posterUrl: string;
  isHost: boolean;
  isPlaying: boolean;
  effectivePlaybackTime: number;
  syncVersion: string;
  onHostSync: (isPlaying: boolean, playbackTime: number, announce?: string) => void;
}

export function PartyPlayer({
  streamUrl,
  posterUrl,
  isHost,
  isPlaying,
  effectivePlaybackTime,
  syncVersion,
  onHostSync,
}: PartyPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const suppressHostEventRef = useRef(false);

  const [autoplayBlocked, setAutoplayBlocked] = useState(false);
  const [ytReloadKey, setYtReloadKey] = useState(0);
  const [ytStartSeconds, setYtStartSeconds] = useState(() => Math.floor(effectivePlaybackTime));
  const [liveClock, setLiveClock] = useState(() => Math.floor(effectivePlaybackTime));

  const youtubeId = extractYoutubeId(streamUrl);

  // Keep a smooth 1-second visual clock synced with Host state
  useEffect(() => {
    setLiveClock(Math.floor(effectivePlaybackTime));
    if (!isPlaying) return;
    const timer = setInterval(() => {
      setLiveClock((sec) => sec + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [effectivePlaybackTime, isPlaying, syncVersion]);

  // Setup HLS / Native MP4 video source
  useEffect(() => {
    if (youtubeId) return;
    const video = videoRef.current;
    if (!video) return;

    if (hlsRef.current) {
      hlsRef.current.destroy();
      hlsRef.current = null;
    }

    const isHls = streamUrl.toLowerCase().includes('.m3u8');
    if (isHls && Hls.isSupported()) {
      const hls = new Hls({ enableWorker: true });
      hlsRef.current = hls;
      hls.loadSource(streamUrl);
      hls.attachMedia(video);
    } else {
      video.src = streamUrl;
    }

    return () => {
      if (hlsRef.current) {
        hlsRef.current.destroy();
        hlsRef.current = null;
      }
    };
  }, [streamUrl, youtubeId]);

  // Guest synchronization for HTML5/HLS video
  useEffect(() => {
    if (youtubeId || isHost) return;
    const video = videoRef.current;
    if (!video) return;

    const drift = Math.abs(video.currentTime - effectivePlaybackTime);
    if (Number.isFinite(effectivePlaybackTime) && drift > 2.5) {
      video.currentTime = effectivePlaybackTime;
    }

    if (isPlaying && video.paused) {
      video
        .play()
        .then(() => setAutoplayBlocked(false))
        .catch(() => setAutoplayBlocked(true));
    } else if (!isPlaying && !video.paused) {
      video.pause();
    }
  }, [youtubeId, isHost, isPlaying, effectivePlaybackTime, syncVersion]);

  const handleManualGuestResync = () => {
    if (youtubeId) {
      setYtStartSeconds(Math.max(0, Math.floor(liveClock)));
      setYtReloadKey((k) => k + 1);
      return;
    }
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.max(0, liveClock);
    if (isPlaying) {
      video
        .play()
        .then(() => setAutoplayBlocked(false))
        .catch(() => setAutoplayBlocked(true));
    } else {
      video.pause();
    }
  };

  const handleHostTogglePlay = () => {
    const nextPlaying = !isPlaying;
    if (youtubeId) {
      const nextTime = Math.max(0, liveClock);
      if (nextPlaying) {
        setYtStartSeconds(nextTime);
        setYtReloadKey((k) => k + 1);
      }
      onHostSync(
        nextPlaying,
        nextTime,
        nextPlaying
          ? `Host đã tiếp tục phát ở ${formatDuration(nextTime)}`
          : `Host đã tạm dừng ở ${formatDuration(nextTime)}`,
      );
      return;
    }

    const video = videoRef.current;
    if (!video) return;
    suppressHostEventRef.current = true;
    const currentTime = Number(video.currentTime.toFixed(1));
    if (nextPlaying) {
      void video.play().catch(() => {});
    } else {
      video.pause();
    }
    setTimeout(() => {
      suppressHostEventRef.current = false;
    }, 300);
    onHostSync(
      nextPlaying,
      currentTime,
      nextPlaying
        ? `Host đã tiếp tục phát ở ${formatDuration(currentTime)}`
        : `Host đã tạm dừng ở ${formatDuration(currentTime)}`,
    );
  };

  const handleHostJump = (deltaSec: number) => {
    if (youtubeId) {
      const target = Math.max(0, liveClock + deltaSec);
      setYtStartSeconds(target);
      setYtReloadKey((k) => k + 1);
      onHostSync(isPlaying, target, `Host đã tua tới ${formatDuration(target)}`);
      return;
    }

    const video = videoRef.current;
    if (!video) return;
    const target = Math.max(0, Number((video.currentTime + deltaSec).toFixed(1)));
    suppressHostEventRef.current = true;
    video.currentTime = target;
    setTimeout(() => {
      suppressHostEventRef.current = false;
    }, 300);
    onHostSync(isPlaying, target, `Host đã tua tới ${formatDuration(target)}`);
  };

  const handleHostForceBroadcast = () => {
    const current = youtubeId ? liveClock : Number((videoRef.current?.currentTime ?? liveClock).toFixed(1));
    onHostSync(isPlaying, current, `Host đã đồng bộ tất cả về ${formatDuration(current)}`);
  };

  const ytEmbedSrc = youtubeId
    ? `${getYoutubeEmbedUrl(youtubeId)}&autoplay=${isPlaying ? 1 : 0}&start=${Math.max(0, ytStartSeconds)}`
    : null;

  return (
    <div className="space-y-3">
      <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-sky-200/15 bg-black shadow-[0_20px_60px_rgba(2,8,24,0.85)]">
        {ytEmbedSrc ? (
          <iframe
            key={`${youtubeId}-${ytReloadKey}`}
            src={ytEmbedSrc}
            title="CineFlow Watch Party Player"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            allowFullScreen
            className="h-full w-full border-0"
          />
        ) : (
          <video
            ref={videoRef}
            poster={posterUrl}
            controls={isHost}
            playsInline
            onPlay={() => {
              if (!isHost || suppressHostEventRef.current || !videoRef.current) return;
              onHostSync(true, Number(videoRef.current.currentTime.toFixed(1)));
            }}
            onPause={() => {
              if (!isHost || suppressHostEventRef.current || !videoRef.current) return;
              onHostSync(false, Number(videoRef.current.currentTime.toFixed(1)));
            }}
            onSeeked={() => {
              if (!isHost || suppressHostEventRef.current || !videoRef.current) return;
              onHostSync(!videoRef.current.paused, Number(videoRef.current.currentTime.toFixed(1)));
            }}
            className="h-full w-full bg-black object-contain"
          />
        )}

        {!isHost && autoplayBlocked && !youtubeId && (
          <div className="absolute inset-0 flex items-center justify-center bg-[#020611]/75 backdrop-blur-sm">
            <button
              type="button"
              onClick={handleManualGuestResync}
              className="starlight-btn inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-bold shadow-xl"
            >
              <Volume2 className="h-4 w-4" />
              Bấm để đồng bộ & bật âm thanh
            </button>
          </div>
        )}
      </div>

      {/* Sync Control Bar */}
      <div className="glass-panel flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3">
        <div className="flex items-center gap-2.5 text-xs">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold ${
              isPlaying
                ? 'border border-emerald-400/35 bg-emerald-500/15 text-emerald-300'
                : 'border border-amber-400/35 bg-amber-500/15 text-amber-300'
            }`}
          >
            <Radio className={`h-3.5 w-3.5 ${isPlaying ? 'animate-pulse' : ''}`} />
            {isPlaying ? 'Đang phát đồng bộ' : 'Đang tạm dừng'}
          </span>
          <span className="font-mono text-sm font-bold text-sky-200">
            {formatDuration(liveClock)}
          </span>
        </div>

        {isHost ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleHostJump(-15)}
              className="inline-flex items-center gap-1 rounded-xl border border-sky-200/15 bg-[#040a1a]/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-sky-300/45 hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              -15s
            </button>
            <button
              type="button"
              onClick={handleHostTogglePlay}
              className="starlight-btn inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-bold"
            >
              {isPlaying ? (
                <>
                  <Pause className="h-3.5 w-3.5" />
                  Tạm dừng phòng
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  Phát đồng bộ
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => handleHostJump(15)}
              className="inline-flex items-center gap-1 rounded-xl border border-sky-200/15 bg-[#040a1a]/80 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-sky-300/45 hover:text-white"
            >
              <RotateCw className="h-3.5 w-3.5" />
              +15s
            </button>
            <button
              type="button"
              onClick={handleHostForceBroadcast}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300/30 bg-sky-300/10 px-3 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-300/20"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Đồng bộ mọi người
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleManualGuestResync}
            className="inline-flex items-center gap-1.5 rounded-xl border border-sky-300/30 bg-sky-300/10 px-3.5 py-1.5 text-xs font-semibold text-sky-200 transition hover:bg-sky-300/20"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            Đồng bộ lại theo Host
          </button>
        )}
      </div>
    </div>
  );
}

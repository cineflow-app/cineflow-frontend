'use client';

import React from 'react';

// Deterministic star positions so SSR & client hydration match 100% with zero mismatch
const STARS = Array.from({ length: 72 }, (_, i) => {
  const x = ((i * 37.3 + 11) % 100).toFixed(2);
  const y = ((i * 53.7 + 7) % 100).toFixed(2);
  const size = i % 9 === 0 ? 3 : i % 3 === 0 ? 2 : 1.25;
  const duration = (3 + (i % 5) * 1.1).toFixed(1);
  const delay = ((i * 0.43) % 6).toFixed(2);
  const tint = i % 5 === 0 ? '#bae6fd' : i % 7 === 0 ? '#93c5fd' : '#f0f9ff';
  return { id: i, x, y, size, duration, delay, tint };
});

export function StarfieldBackground() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 -z-10 overflow-hidden select-none"
    >
      {/* Soft pale-blue night sky nebula glows */}
      <div className="animate-float-glow absolute -top-32 left-1/4 h-[34rem] w-[34rem] rounded-full bg-sky-400/12 blur-[130px]" />
      <div
        className="animate-float-glow absolute top-1/3 -right-24 h-[28rem] w-[28rem] rounded-full bg-blue-300/10 blur-[120px]"
        style={{ animationDelay: '-5s' }}
      />
      <div
        className="animate-float-glow absolute -bottom-32 left-1/3 h-[26rem] w-[26rem] rounded-full bg-cyan-300/8 blur-[120px]"
        style={{ animationDelay: '-9s' }}
      />

      {/* Twinkling starfield */}
      {STARS.map((star) => (
        <span
          key={star.id}
          className="animate-twinkle absolute rounded-full"
          style={
            {
              left: `${star.x}%`,
              top: `${star.y}%`,
              width: `${star.size}px`,
              height: `${star.size}px`,
              backgroundColor: star.tint,
              boxShadow: star.size >= 2.5 ? `0 0 10px ${star.tint}` : 'none',
              '--twinkle-duration': `${star.duration}s`,
              '--twinkle-delay': `${star.delay}s`,
            } as React.CSSProperties
          }
        />
      ))}

      {/* Subtle shooting stars */}
      <span
        className="animate-shooting-star absolute top-[14%] right-[18%] h-[1.5px] w-28 rounded-full bg-gradient-to-l from-sky-200 via-sky-300/60 to-transparent"
        style={{ animationDelay: '2s' }}
      />
      <span
        className="animate-shooting-star absolute top-[32%] right-[42%] h-[1.5px] w-24 rounded-full bg-gradient-to-l from-cyan-100 via-sky-200/50 to-transparent"
        style={{ animationDelay: '7.5s' }}
      />
    </div>
  );
}
